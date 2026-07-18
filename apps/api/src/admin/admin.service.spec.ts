import {
  getConnectionToken,
  getModelToken,
  MongooseModule,
} from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection, Model } from 'mongoose';
import {
  MerchantDocument,
  MerchantEntity,
  MerchantSchema,
} from '../merchants/schemas/merchant.schema';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import {
  TransactionDocument,
  TransactionEntity,
  TransactionSchema,
} from '../transactions/schemas/transaction.schema';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  const mongoContext = new MongoMemoryTestContext();
  let service: AdminService;
  let connection: Connection;
  let merchantModel: Model<MerchantDocument>;
  let transactionModel: Model<TransactionDocument>;

  beforeAll(async () => {
    const uri = await mongoContext.start();

    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri),
        MongooseModule.forFeature([
          { name: MerchantEntity.name, schema: MerchantSchema },
          { name: TransactionEntity.name, schema: TransactionSchema },
        ]),
      ],
      providers: [AdminService],
    }).compile();

    service = moduleRef.get(AdminService);
    connection = moduleRef.get<Connection>(getConnectionToken());
    merchantModel = moduleRef.get<Model<MerchantDocument>>(
      getModelToken(MerchantEntity.name),
    );
    transactionModel = moduleRef.get<Model<TransactionDocument>>(
      getModelToken(TransactionEntity.name),
    );
  });

  afterEach(async () => {
    await connection.dropDatabase();
  });

  afterAll(async () => {
    await connection.close();
    await mongoContext.stop();
  });

  it('returns flagged transactions with the merchant business name and reasons, paginated', async () => {
    const merchant = await merchantModel.create({
      businessName: 'Amaka Foods',
      ownerFullName: 'Amaka Obi',
      email: 'amaka@example.com',
      phone: '+2348012345678',
      passwordHash: 'hashed',
      kycStatus: 'SUBMITTED',
      monnifyAccountReference: 'PROOFR-ACC-1',
      monnifyReservedAccounts: [],
    });

    await transactionModel.create({
      merchantId: merchant._id,
      monnifyTransactionReference: 'MNFY-FLAGGED-1',
      accountReference: 'PROOFR-ACC-1',
      amount: 5000,
      paymentSourceAccountNumber: '0123456789',
      paymentSourceAccountName: 'Some Payer',
      paymentSourceBankName: 'GTBank',
      paidOn: new Date('2026-01-01T10:00:00.000Z'),
      verified: false,
      fraudFlags: ['SELF_FUNDING'],
      rawPayload: {},
    });
    await transactionModel.create({
      merchantId: merchant._id,
      monnifyTransactionReference: 'MNFY-CLEAN-1',
      accountReference: 'PROOFR-ACC-1',
      amount: 3000,
      paymentSourceAccountNumber: '0999999999',
      paymentSourceAccountName: 'Another Payer',
      paymentSourceBankName: 'Zenith Bank',
      paidOn: new Date('2026-01-02T10:00:00.000Z'),
      verified: true,
      fraudFlags: [],
      rawPayload: {},
    });

    const result = await service.getFraudQueue({ page: 1, limit: 20 });

    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      merchantBusinessName: 'Amaka Foods',
      fraudFlags: ['SELF_FUNDING'],
      amount: 5000,
    });
  });

  it('returns an empty queue when nothing is flagged', async () => {
    const result = await service.getFraudQueue({ page: 1, limit: 20 });
    expect(result.total).toBe(0);
    expect(result.items).toEqual([]);
  });
});
