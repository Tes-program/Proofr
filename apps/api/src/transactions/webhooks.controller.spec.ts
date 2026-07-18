import { ConfigModule } from '@nestjs/config';
import { INestApplication } from '@nestjs/common';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import {
  computeMonnifySignature,
  MONNIFY_SIGNATURE_HEADER,
} from '../monnify/monnify-signature.util';
import { MerchantsService } from '../merchants/merchants.service';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import { TransactionsModule } from './transactions.module';
import { MonnifyService } from '../monnify/monnify.service';

describe('WebhooksController (integration)', () => {
  const mongoContext = new MongoMemoryTestContext();
  let app: INestApplication;
  let connection: Connection;
  const secretKey = 'test-secret-key';
  const merchantId = '507f1f77bcf86cd799439011';

  const payload = {
    eventType: 'SUCCESSFUL_TRANSACTION',
    eventData: {
      transactionReference: 'MNFY-WEBHOOK-TEST-1',
      paymentReference: 'PAY-1',
      amountPaid: '15000.00',
      paidOn: '2026-01-01T10:00:00.000Z',
      paymentStatus: 'PAID',
      product: { type: 'RESERVED_ACCOUNT', reference: 'PROOFR-ACC-1' },
      accountDetails: {
        accountNumber: '0123456789',
        accountName: 'Payer',
        bankCode: '058',
      },
    },
  };
  const rawBody = JSON.stringify(payload);

  beforeAll(async () => {
    process.env['MONNIFY_SECRET_KEY'] = secretKey;
    process.env['JWT_SECRET'] = 'test-jwt-secret';
    process.env['JWT_EXPIRES_IN_SECONDS'] = '3600';
    process.env['ADMIN_API_KEY'] = 'test-admin-key';
    const uri = await mongoContext.start();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(uri),
        TransactionsModule,
      ],
    })
      .overrideProvider(MerchantsService)
      .useValue({
        findByMonnifyAccountReference: jest.fn().mockResolvedValue({
          id: merchantId,
          monnifyReservedAccounts: [],
        }),
      })
      .overrideProvider(MonnifyService)
      .useValue({})
      .compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    await app.init();
    connection = moduleRef.get<Connection>(getConnectionToken());
  });

  afterEach(async () => {
    await connection.dropDatabase();
  });

  afterAll(async () => {
    await connection.close();
    await app.close();
    await mongoContext.stop();
  });

  it('accepts a webhook with a valid signature and returns 200', async () => {
    const signature = computeMonnifySignature(rawBody, secretKey);

    const response = await request(app.getHttpServer())
      .post('/webhooks/monnify')
      .set('Content-Type', 'application/json')
      .set(MONNIFY_SIGNATURE_HEADER, signature)
      .send(rawBody);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ received: true });
  });

  it('rejects a webhook with an invalid signature before any ingestion logic runs, with 401', async () => {
    const response = await request(app.getHttpServer())
      .post('/webhooks/monnify')
      .set('Content-Type', 'application/json')
      .set(MONNIFY_SIGNATURE_HEADER, 'clearly-not-a-valid-signature')
      .send(rawBody);

    expect(response.status).toBe(401);
  });

  it('rejects a webhook with no signature header at all, with 401', async () => {
    const response = await request(app.getHttpServer())
      .post('/webhooks/monnify')
      .set('Content-Type', 'application/json')
      .send(rawBody);

    expect(response.status).toBe(401);
  });
});
