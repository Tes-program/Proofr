import { InjectModel } from '@nestjs/mongoose';
import { Injectable, Logger } from '@nestjs/common';
import type {
  MonnifyWebhookPayload,
  PaginatedResponse,
  PaginationQuery,
  Transaction,
} from '@proofr/shared-types';
import { Model, Types } from 'mongoose';
import { UnknownReservedAccountException } from '../common/exceptions/domain-exceptions';
import {
  buildPaginatedResponse,
  paginationSkip,
} from '../common/utils/pagination.util';
import {
  FraudRulesService,
  VELOCITY_WINDOW_MS,
  IDENTICAL_TRANSFERS_WINDOW_MS,
} from '../fraud/fraud-rules.service';
import { parseMonnifyPaidOn } from '../monnify/monnify-date.util';
import { MerchantsService } from '../merchants/merchants.service';
import { toTransactionDto } from './mappers/transaction.mapper';
import {
  TransactionDocument,
  TransactionEntity,
} from './schemas/transaction.schema';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    @InjectModel(TransactionEntity.name)
    private readonly transactionModel: Model<TransactionDocument>,
    private readonly merchantsService: MerchantsService,
    private readonly fraudRulesService: FraudRulesService,
  ) {}

  /**
   * Ingests a single Monnify webhook delivery. Idempotent on
   * monnifyTransactionReference: a duplicate delivery matches the existing
   * document via $setOnInsert (which only applies on insert) and is a
   * complete no-op — no double-counted revenue, no re-run fraud rules.
   *
   * This is the single most important code path in the codebase; see
   * transactions.service.spec.ts for the idempotency proof.
   */
  async ingestWebhook(payload: MonnifyWebhookPayload): Promise<void> {
    const accountReference = payload.eventData.product?.reference;
    if (!accountReference) {
      throw new UnknownReservedAccountException(
        '(missing product.reference in payload)',
      );
    }

    const merchant =
      await this.merchantsService.findByMonnifyAccountReference(
        accountReference,
      );
    if (!merchant) {
      throw new UnknownReservedAccountException(accountReference);
    }

    const accountDetails = payload.eventData.accountDetails;
    const paymentSourceAccountNumber = accountDetails?.accountNumber ?? null;

    const paidOn = parseMonnifyPaidOn(payload.eventData.paidOn);
    const amount = payload.eventData.amountPaid;

    const upsertResult = await this.transactionModel.findOneAndUpdate(
      { monnifyTransactionReference: payload.eventData.transactionReference },
      {
        $setOnInsert: {
          merchantId: new Types.ObjectId(merchant.id),
          monnifyTransactionReference: payload.eventData.transactionReference,
          accountReference,
          amount,
          paymentSourceAccountNumber,
          paymentSourceAccountName: accountDetails?.accountName ?? null,
          paymentSourceBankName: accountDetails?.bankCode ?? null,
          paidOn,
          verified: true,
          fraudFlags: [],
          rawPayload: payload,
        },
      },
      { upsert: true, new: true, includeResultMetadata: true },
    );

    const wasNewlyInserted = Boolean(upsertResult.lastErrorObject?.upserted);
    if (!wasNewlyInserted) {
      this.logger.log(
        `Duplicate webhook delivery ignored for transactionReference=${payload.eventData.transactionReference}`,
      );
      return;
    }

    const insertedDoc = upsertResult.value;
    if (!insertedDoc) {
      // Should be unreachable: rawResult with upserted=true always returns the new document.
      throw new Error('Upsert reported a new insert but returned no document.');
    }

    const flags = await this.evaluateFraudFlags({
      merchantId: merchant.id,
      merchantReservedAccountNumbers: merchant.monnifyReservedAccounts.map(
        (a) => a.accountNumber,
      ),
      paymentSourceAccountNumber,
      amount,
      paidOn,
    });

    if (flags.length > 0) {
      await this.transactionModel.updateOne(
        { _id: insertedDoc._id },
        { $set: { fraudFlags: flags, verified: false } },
      );
    }
  }

  private async evaluateFraudFlags(params: {
    merchantId: string;
    merchantReservedAccountNumbers: string[];
    paymentSourceAccountNumber: string | null;
    amount: number;
    paidOn: Date;
  }): Promise<ReturnType<FraudRulesService['evaluate']>> {
    const merchantObjectId = new Types.ObjectId(params.merchantId);

    const velocityWindowStart = new Date(
      params.paidOn.getTime() - VELOCITY_WINDOW_MS,
    );
    const transactionsInVelocityWindowPromise =
      this.transactionModel.countDocuments({
        merchantId: merchantObjectId,
        paidOn: { $gte: velocityWindowStart, $lte: params.paidOn },
      });

    const identicalTransfersInWindowPromise = params.paymentSourceAccountNumber
      ? this.transactionModel.countDocuments({
          merchantId: merchantObjectId,
          paymentSourceAccountNumber: params.paymentSourceAccountNumber,
          amount: params.amount,
          paidOn: {
            $gte: new Date(
              params.paidOn.getTime() - IDENTICAL_TRANSFERS_WINDOW_MS,
            ),
            $lte: params.paidOn,
          },
        })
      : Promise.resolve(0);

    const [transactionsInVelocityWindow, identicalTransfersInWindow] =
      await Promise.all([
        transactionsInVelocityWindowPromise,
        identicalTransfersInWindowPromise,
      ]);

    return this.fraudRulesService.evaluate({
      paymentSourceAccountNumber: params.paymentSourceAccountNumber,
      merchantReservedAccountNumbers: params.merchantReservedAccountNumbers,
      transactionsInVelocityWindow,
      identicalTransfersInWindow,
    });
  }

  async listForMerchant(
    merchantId: string,
    pagination: PaginationQuery,
  ): Promise<PaginatedResponse<Transaction>> {
    const merchantObjectId = new Types.ObjectId(merchantId);
    const [docs, total] = await Promise.all([
      this.transactionModel
        .find({ merchantId: merchantObjectId })
        .sort({ paidOn: -1 })
        .skip(paginationSkip(pagination))
        .limit(pagination.limit)
        .lean(),
      this.transactionModel.countDocuments({ merchantId: merchantObjectId }),
    ]);

    return buildPaginatedResponse(
      docs.map((doc) => toTransactionDto(doc)),
      total,
      pagination,
    );
  }

  /** Used by the revenue engine — deliberately in-memory reduction for now, see RevenueService. */
  async findAllForMerchantInRange(
    merchantId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<Transaction[]> {
    const docs = await this.transactionModel
      .find({
        merchantId: new Types.ObjectId(merchantId),
        paidOn: { $gte: periodStart, $lte: periodEnd },
      })
      .sort({ paidOn: 1 })
      .lean();
    return docs.map((doc) => toTransactionDto(doc));
  }

  /** Used by report generation to snapshot how many transactions were flagged in the period. */
  async countFlaggedForMerchantInRange(
    merchantId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<number> {
    return this.transactionModel.countDocuments({
      merchantId: new Types.ObjectId(merchantId),
      paidOn: { $gte: periodStart, $lte: periodEnd },
      fraudFlags: { $exists: true, $ne: [] },
    });
  }
}
