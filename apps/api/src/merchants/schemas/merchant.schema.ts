import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { KycStatus, ReservedAccount } from '@proofr/shared-types';
import { Document, Types } from 'mongoose';

@Schema({
  collection: 'merchants',
  timestamps: { createdAt: true, updatedAt: true },
})
export class MerchantEntity {
  @Prop({ required: true, trim: true })
  businessName!: string;

  @Prop({ required: true, trim: true })
  ownerFullName!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true })
  phone!: string;

  /** bcrypt/bcryptjs hash — never selected into a response DTO. */
  @Prop({ required: true })
  passwordHash!: string;

  /** Passed straight through to Monnify's reserve-account call, never re-verified. */
  @Prop()
  bvn?: string;

  @Prop()
  nin?: string;

  @Prop({
    type: String,
    required: true,
    enum: ['PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED'],
    default: 'PENDING',
  })
  kycStatus!: KycStatus;

  @Prop({ type: String, default: null, index: true })
  monnifyAccountReference!: string | null;

  @Prop({
    type: [{ bankName: String, accountNumber: String, accountName: String }],
    default: [],
  })
  monnifyReservedAccounts!: ReservedAccount[];

  createdAt!: Date;
  updatedAt!: Date;
}

export type MerchantDocument = MerchantEntity &
  Document & { _id: Types.ObjectId };
export const MerchantSchema = SchemaFactory.createForClass(MerchantEntity);
