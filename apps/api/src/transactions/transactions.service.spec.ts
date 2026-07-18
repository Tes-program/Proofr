import {
  getConnectionToken,
  getModelToken,
  MongooseModule,
} from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { MonnifyWebhookPayload } from '@proofr/shared-types';
import type { Connection, Model } from 'mongoose';
import { Types } from 'mongoose';
import { UnknownReservedAccountException } from '../common/exceptions/domain-exceptions';
import { FraudRulesService } from '../fraud/fraud-rules.service';
import { MerchantsService } from '../merchants/merchants.service';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import {
  TransactionDocument,
  TransactionEntity,
  TransactionSchema,
} from './schemas/transaction.schema';
import { TransactionsService } from './transactions.service';

function buildPayload(
  transactionReference: string,
  overrides: Partial<MonnifyWebhookPayload['eventData']> = {},
): MonnifyWebhookPayload {
  return {
    eventType: 'SUCCESSFUL_TRANSACTION',
    eventData: {
      transactionReference,
      paymentReference: `PAY-${transactionReference}`,
      amountPaid: 15000,
      paidOn: '2026-01-01T10:00:00.000Z',
      paymentStatus: 'PAID',
      product: { type: 'RESERVED_ACCOUNT', reference: 'PROOFR-ACC-1' },
      accountDetails: {
        accountNumber: '0111111111',
        accountName: 'Payer One',
        bankCode: '058',
      },
      ...overrides,
    },
  };
}

describe('TransactionsService', () => {
  const mongoContext = new MongoMemoryTestContext();
  let service: TransactionsService;
  let connection: Connection;
  let txModel: Model<TransactionDocument>;
  let merchantsService: { findByMonnifyAccountReference: jest.Mock };
  const merchantId = new Types.ObjectId().toHexString();

  beforeAll(async () => {
    const uri = await mongoContext.start();
    merchantsService = { findByMonnifyAccountReference: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri),
        MongooseModule.forFeature([
          { name: TransactionEntity.name, schema: TransactionSchema },
        ]),
      ],
      providers: [
        TransactionsService,
        FraudRulesService,
        { provide: MerchantsService, useValue: merchantsService },
      ],
    }).compile();

    service = moduleRef.get(TransactionsService);
    connection = moduleRef.get<Connection>(getConnectionToken());
    txModel = moduleRef.get<Model<TransactionDocument>>(
      getModelToken(TransactionEntity.name),
    );
  });

  beforeEach(() => {
    merchantsService.findByMonnifyAccountReference.mockResolvedValue({
      id: merchantId,
      monnifyReservedAccounts: [
        {
          bankName: 'Wema Bank',
          accountNumber: '9999999999',
          accountName: 'Merchant Own Account',
        },
      ],
    });
  });

  afterEach(async () => {
    await connection.dropDatabase();
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await connection.close();
    await mongoContext.stop();
  });

  const transactionModel = () => txModel;

  it('ingests a brand-new webhook delivery as exactly one transaction document', async () => {
    await service.ingestWebhook(buildPayload('MNFY-TEST-001'));

    const docs = await transactionModel().find({
      monnifyTransactionReference: 'MNFY-TEST-001',
    });
    expect(docs).toHaveLength(1);
    expect(docs[0]?.amount).toBe(15000);
  });

  it('THE CRITICAL TEST: ingesting the identical webhook payload twice is idempotent — one document, revenue not double-counted', async () => {
    const payload = buildPayload('MNFY-TEST-DUPLICATE');

    await service.ingestWebhook(payload);
    await service.ingestWebhook(payload); // exact same delivery, simulating a Monnify retry

    const docs = await transactionModel().find({
      monnifyTransactionReference: 'MNFY-TEST-DUPLICATE',
    });
    expect(docs).toHaveLength(1);

    const totalAmount = docs.reduce((sum, doc) => sum + doc.amount, 0);
    expect(totalAmount).toBe(15000); // not 30000 — the naive double-count bug this test guards against
  });

  it('remains idempotent even when the duplicate arrives after other unrelated transactions', async () => {
    const payload = buildPayload('MNFY-TEST-INTERLEAVED');

    await service.ingestWebhook(payload);
    await service.ingestWebhook(buildPayload('MNFY-TEST-OTHER'));
    await service.ingestWebhook(payload); // duplicate of the first, arriving later

    const docs = await transactionModel().find({
      monnifyTransactionReference: 'MNFY-TEST-INTERLEAVED',
    });
    expect(docs).toHaveLength(1);
  });

  it('throws UnknownReservedAccountException when no merchant matches the account reference', async () => {
    merchantsService.findByMonnifyAccountReference.mockResolvedValue(null);

    await expect(
      service.ingestWebhook(buildPayload('MNFY-TEST-UNKNOWN')),
    ).rejects.toBeInstanceOf(UnknownReservedAccountException);
  });

  it('flags SELF_FUNDING when the payer account is one of the merchant own reserved accounts', async () => {
    await service.ingestWebhook(
      buildPayload('MNFY-TEST-SELF-FUNDING', {
        accountDetails: {
          accountNumber: '9999999999', // matches the merchant's own reserved account
          accountName: 'Merchant Own Account',
          bankCode: '058',
        },
      }),
    );

    const doc = await transactionModel().findOne({
      monnifyTransactionReference: 'MNFY-TEST-SELF-FUNDING',
    });
    expect(doc?.fraudFlags).toContain('SELF_FUNDING');
    expect(doc?.verified).toBe(false);
  });

  it('flags VELOCITY_SPIKE on the 5th transaction landing within a 10-minute window', async () => {
    const baseTime = new Date('2026-02-01T09:00:00.000Z').getTime();
    for (let i = 0; i < 4; i += 1) {
      await service.ingestWebhook(
        buildPayload(`MNFY-VELOCITY-${i}`, {
          paidOn: new Date(baseTime + i * 60_000).toISOString(),
        }),
      );
    }

    await service.ingestWebhook(
      buildPayload('MNFY-VELOCITY-4', {
        paidOn: new Date(baseTime + 4 * 60_000).toISOString(),
      }),
    );

    const fifth = await transactionModel().findOne({
      monnifyTransactionReference: 'MNFY-VELOCITY-4',
    });
    expect(fifth?.fraudFlags).toContain('VELOCITY_SPIKE');
  });

  it('does not flag a normal, isolated transaction', async () => {
    await service.ingestWebhook(buildPayload('MNFY-TEST-NORMAL'));

    const doc = await transactionModel().findOne({
      monnifyTransactionReference: 'MNFY-TEST-NORMAL',
    });
    expect(doc?.fraudFlags).toEqual([]);
    expect(doc?.verified).toBe(true);
  });

  describe('listForMerchant', () => {
    it('paginates a merchant transaction list, newest first', async () => {
      await service.ingestWebhook(
        buildPayload('MNFY-LIST-1', { paidOn: '2026-01-01T09:00:00.000Z' }),
      );
      await service.ingestWebhook(
        buildPayload('MNFY-LIST-2', { paidOn: '2026-01-02T09:00:00.000Z' }),
      );

      const result = await service.listForMerchant(merchantId, {
        page: 1,
        limit: 10,
      });
      expect(result.total).toBe(2);
      expect(result.items[0]?.monnifyTransactionReference).toBe('MNFY-LIST-2');
    });
  });
});
