import { randomBytes } from 'node:crypto';
import { InjectModel } from '@nestjs/mongoose';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  ProofOfRevenueReport,
  RevenueSummary,
} from '@proofr/shared-types';
import { Model, Types } from 'mongoose';
import { ReportNotFoundException } from '../common/exceptions/domain-exceptions';
import { MerchantsService } from '../merchants/merchants.service';
import { RevenueService } from '../revenue/revenue.service';
import { TransactionsService } from '../transactions/transactions.service';
import { toReportDto } from './mappers/report.mapper';
import { ReportDocument, ReportEntity } from './schemas/report.schema';

/** A report snapshots the trailing 90 days of activity as "current" revenue. */
const REPORT_PERIOD_DAYS = 90;
const SHARE_TOKEN_BYTES = 16;

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(ReportEntity.name)
    private readonly reportModel: Model<ReportDocument>,
    private readonly merchantsService: MerchantsService,
    private readonly revenueService: RevenueService,
    private readonly transactionsService: TransactionsService,
    private readonly config: ConfigService,
  ) {}

  private currentPeriod(): { periodStart: Date; periodEnd: Date } {
    const periodEnd = new Date();
    const periodStart = new Date(
      periodEnd.getTime() - REPORT_PERIOD_DAYS * 24 * 60 * 60 * 1000,
    );
    return { periodStart, periodEnd };
  }

  /**
   * A read-only peek at the current revenue summary — used by the mobile
   * dashboard, which needs this on every view and must not create a new
   * Report/shareToken document each time (that's what generate() is for).
   */
  async getRevenueSummary(merchantId: string): Promise<RevenueSummary> {
    const { periodStart, periodEnd } = this.currentPeriod();
    return this.revenueService.summarize(merchantId, periodStart, periodEnd);
  }

  async generate(merchantId: string): Promise<ProofOfRevenueReport> {
    const merchant = await this.merchantsService.findById(merchantId);
    const { periodStart, periodEnd } = this.currentPeriod();

    const [revenueSummary, fraudFlagCount] = await Promise.all([
      this.revenueService.summarize(merchantId, periodStart, periodEnd),
      this.transactionsService.countFlaggedForMerchantInRange(
        merchantId,
        periodStart,
        periodEnd,
      ),
    ]);

    const created = await this.reportModel.create({
      merchantId: new Types.ObjectId(merchantId),
      generatedAt: periodEnd,
      merchant: {
        businessName: merchant.businessName,
        kycStatus: merchant.kycStatus,
      },
      revenueSummary,
      fraudFlagCount,
      shareToken: randomBytes(SHARE_TOKEN_BYTES).toString('hex'),
    });

    return toReportDto(created, this.config.getOrThrow<string>('APP_WEB_URL'));
  }

  async getByShareToken(shareToken: string): Promise<ProofOfRevenueReport> {
    const doc = await this.reportModel.findOne({ shareToken }).lean();
    if (!doc) {
      throw new ReportNotFoundException(shareToken);
    }
    return toReportDto(doc, this.config.getOrThrow<string>('APP_WEB_URL'));
  }
}
