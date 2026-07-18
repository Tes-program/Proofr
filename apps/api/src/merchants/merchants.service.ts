import { InjectModel } from '@nestjs/mongoose';
import { Injectable, Logger } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import type {
  Merchant,
  MerchantRegistrationInput,
  PaginationQuery,
} from '@proofr/shared-types';
import { Model, Types } from 'mongoose';
import {
  DuplicateMerchantEmailException,
  MerchantNotFoundException,
} from '../common/exceptions/domain-exceptions';
import {
  buildPaginatedResponse,
  paginationSkip,
} from '../common/utils/pagination.util';
import { MonnifyService } from '../monnify/monnify.service';
import { toMerchantDto } from './mappers/merchant.mapper';
import { MerchantDocument, MerchantEntity } from './schemas/merchant.schema';

const BCRYPT_SALT_ROUNDS = 10;
/** A MongoDB duplicate-key error carries this code — never re-thrown raw. */
const MONGO_DUPLICATE_KEY_ERROR_CODE = 11000;

@Injectable()
export class MerchantsService {
  private readonly logger = new Logger(MerchantsService.name);

  constructor(
    @InjectModel(MerchantEntity.name)
    private readonly merchantModel: Model<MerchantDocument>,
    private readonly monnifyService: MonnifyService,
  ) {}

  async register(input: MerchantRegistrationInput): Promise<Merchant> {
    const normalizedEmail = input.email.toLowerCase();

    const existing = await this.merchantModel
      .findOne({ email: normalizedEmail })
      .lean();
    if (existing) {
      throw new DuplicateMerchantEmailException(normalizedEmail);
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    const merchantId = new Types.ObjectId();

    const hasKycInput = Boolean(input.bvn || input.nin);
    let monnifyAccountReference: string | null = null;
    let monnifyReservedAccounts: Merchant['monnifyReservedAccounts'] = [];

    if (hasKycInput) {
      const accountReference = `PROOFR-${merchantId.toHexString()}`;
      const reserved = await this.monnifyService.reserveAccount({
        accountReference,
        accountName: input.businessName,
        customerEmail: normalizedEmail,
        customerName: input.ownerFullName,
        bvn: input.bvn,
        nin: input.nin,
      });
      monnifyAccountReference = reserved.accountReference;
      monnifyReservedAccounts = reserved.accounts.map((account) => ({
        bankName: account.bankName,
        accountNumber: account.accountNumber,
        accountName: account.accountName,
      }));
    }

    try {
      const created = await this.merchantModel.create({
        _id: merchantId,
        businessName: input.businessName,
        ownerFullName: input.ownerFullName,
        email: normalizedEmail,
        phone: input.phone,
        passwordHash,
        bvn: input.bvn,
        nin: input.nin,
        kycStatus: hasKycInput ? 'SUBMITTED' : 'PENDING',
        monnifyAccountReference,
        monnifyReservedAccounts,
      });
      return toMerchantDto(created);
    } catch (error) {
      if (isMongoDuplicateKeyError(error)) {
        throw new DuplicateMerchantEmailException(normalizedEmail);
      }
      this.logger.error(
        `Failed to persist merchant for email=${normalizedEmail}`,
        error,
      );
      throw error;
    }
  }

  async findById(merchantId: string): Promise<Merchant> {
    const doc = await this.merchantModel.findById(merchantId);
    if (!doc) {
      throw new MerchantNotFoundException(merchantId);
    }
    return toMerchantDto(doc);
  }

  /** Internal-only accessor — returns the full document (with passwordHash) for auth use. */
  async findByEmailWithCredentials(
    email: string,
  ): Promise<MerchantDocument | null> {
    return this.merchantModel.findOne({ email: email.toLowerCase() });
  }

  /** Internal-only accessor used by webhook ingestion to resolve the owning merchant. */
  async findByMonnifyAccountReference(accountReference: string): Promise<{
    id: string;
    monnifyReservedAccounts: Merchant['monnifyReservedAccounts'];
  } | null> {
    const doc = await this.merchantModel
      .findOne({ monnifyAccountReference: accountReference })
      .select('monnifyReservedAccounts')
      .lean();
    if (!doc) {
      return null;
    }
    return {
      id: doc._id.toHexString(),
      monnifyReservedAccounts: doc.monnifyReservedAccounts,
    };
  }

  async list(pagination: PaginationQuery) {
    const [docs, total] = await Promise.all([
      this.merchantModel
        .find()
        .sort({ createdAt: -1 })
        .skip(paginationSkip(pagination))
        .limit(pagination.limit)
        .lean(),
      this.merchantModel.countDocuments(),
    ]);

    return buildPaginatedResponse(
      docs.map((doc) => toMerchantDto(doc)),
      total,
      pagination,
    );
  }
}

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === MONGO_DUPLICATE_KEY_ERROR_CODE
  );
}
