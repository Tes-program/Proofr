import { ConfigService } from '@nestjs/config';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import { Types } from 'mongoose';
import { ReportNotFoundException } from '../common/exceptions/domain-exceptions';
import { MerchantsService } from '../merchants/merchants.service';
import { RevenueService } from '../revenue/revenue.service';
import { MongoMemoryTestContext } from '../test-utils/mongo-memory.util';
import { TransactionsService } from '../transactions/transactions.service';
import { ReportsService } from './reports.service';
import { ReportEntity, ReportSchema } from './schemas/report.schema';

describe('ReportsService', () => {
  const mongoContext = new MongoMemoryTestContext();
  let service: ReportsService;
  let connection: Connection;
  let merchantsService: { findById: jest.Mock };
  let revenueService: { summarize: jest.Mock };
  let transactionsService: { countFlaggedForMerchantInRange: jest.Mock };

  const merchantId = new Types.ObjectId().toHexString();

  beforeAll(async () => {
    const uri = await mongoContext.start();

    merchantsService = {
      findById: jest.fn().mockResolvedValue({
        id: merchantId,
        businessName: 'Amaka Foods',
        ownerFullName: 'Amaka Obi',
        email: 'amaka@example.com',
        phone: '+2348012345678',
        kycStatus: 'SUBMITTED',
        monnifyAccountReference: 'PROOFR-ACC-1',
        monnifyReservedAccounts: [],
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      }),
    };
    revenueService = {
      summarize: jest.fn().mockResolvedValue({
        merchantId,
        periodStart: new Date('2025-10-19T00:00:00.000Z'),
        periodEnd: new Date('2026-01-17T00:00:00.000Z'),
        grossInflow: 100000,
        verifiedRevenue: 90000,
        flaggedAmount: 10000,
        transactionCount: 12,
        dailyTrend: [],
        revenueConfidenceScore: 85,
      }),
    };
    transactionsService = {
      countFlaggedForMerchantInRange: jest.fn().mockResolvedValue(2),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri),
        MongooseModule.forFeature([
          { name: ReportEntity.name, schema: ReportSchema },
        ]),
      ],
      providers: [
        ReportsService,
        { provide: MerchantsService, useValue: merchantsService },
        { provide: RevenueService, useValue: revenueService },
        { provide: TransactionsService, useValue: transactionsService },
        {
          provide: ConfigService,
          useValue: { getOrThrow: () => 'https://proofr.example.com' },
        },
      ],
    }).compile();

    service = moduleRef.get(ReportsService);
    connection = moduleRef.get<Connection>(getConnectionToken());
  });

  afterEach(async () => {
    await connection.dropDatabase();
  });

  afterAll(async () => {
    await connection.close();
    await mongoContext.stop();
  });

  it('generates a report snapshotting the current revenue summary and fraud flag count', async () => {
    const report = await service.generate(merchantId);

    expect(report.merchant).toEqual({
      businessName: 'Amaka Foods',
      kycStatus: 'SUBMITTED',
    });
    expect(report.fraudFlagCount).toBe(2);
    expect(report.revenueSummary.revenueConfidenceScore).toBe(85);
    expect(report.shareableUrl).toMatch(
      /^https:\/\/proofr\.example\.com\/lender\//,
    );
  });

  it('never leaks PII through the public report — asserted by explicit absence, not just presence of allowed fields', async () => {
    const generated = await service.generate(merchantId);
    // shareableUrl is always `${base}/lender/${token}` (see toReportDto), so the split always has 2 parts.
    const shareToken = generated.shareableUrl.split('/lender/')[1] as string;
    const publicReport = await service.getByShareToken(shareToken);

    const serialized = JSON.stringify(publicReport);
    expect(serialized).not.toContain('amaka@example.com');
    expect(serialized).not.toContain('+2348012345678');
    expect(serialized.toLowerCase()).not.toContain('bvn');
    expect(serialized.toLowerCase()).not.toContain('nin');
    expect(serialized.toLowerCase()).not.toContain('passwordhash');
    expect(Object.keys(publicReport.merchant).sort()).toEqual([
      'businessName',
      'kycStatus',
    ]);
  });

  it('throws ReportNotFoundException for an unknown share token', async () => {
    await expect(
      service.getByShareToken('does-not-exist'),
    ).rejects.toBeInstanceOf(ReportNotFoundException);
  });

  it('getRevenueSummary returns a summary without persisting a Report document', async () => {
    const summary = await service.getRevenueSummary(merchantId);

    expect(summary.revenueConfidenceScore).toBe(85);
    const countAfter = await connection.collection('reports').countDocuments();
    expect(countAfter).toBe(0);
  });
});
