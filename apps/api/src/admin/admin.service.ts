import { InjectModel } from '@nestjs/mongoose';
import { Injectable } from '@nestjs/common';
import type {
  FraudQueueEntry,
  PaginatedResponse,
  PaginationQuery,
} from '@proofr/shared-types';
import { Model, Types } from 'mongoose';
import {
  buildPaginatedResponse,
  paginationSkip,
} from '../common/utils/pagination.util';
import {
  TransactionDocument,
  TransactionEntity,
} from '../transactions/schemas/transaction.schema';

interface PopulatedMerchantRef {
  _id: Types.ObjectId;
  businessName: string;
}

const FRAUD_QUEUE_FILTER = { fraudFlags: { $exists: true, $ne: [] } };

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(TransactionEntity.name)
    private readonly transactionModel: Model<TransactionDocument>,
  ) {}

  /**
   * Single populate() call — Mongoose batches the merchant lookups into one
   * additional $in query, never one query per flagged transaction.
   */
  async getFraudQueue(
    pagination: PaginationQuery,
  ): Promise<PaginatedResponse<FraudQueueEntry>> {
    const [docs, total] = await Promise.all([
      this.transactionModel
        .find(FRAUD_QUEUE_FILTER)
        .sort({ paidOn: -1 })
        .skip(paginationSkip(pagination))
        .limit(pagination.limit)
        .populate<{ merchantId: PopulatedMerchantRef }>({
          path: 'merchantId',
          select: 'businessName',
        })
        .lean(),
      this.transactionModel.countDocuments(FRAUD_QUEUE_FILTER),
    ]);

    const items: FraudQueueEntry[] = docs.map((doc) => ({
      transactionId: doc._id.toHexString(),
      merchantId: doc.merchantId._id.toHexString(),
      merchantBusinessName: doc.merchantId.businessName,
      amount: doc.amount,
      paidOn: doc.paidOn,
      fraudFlags: doc.fraudFlags,
    }));

    return buildPaginatedResponse(items, total, pagination);
  }
}
