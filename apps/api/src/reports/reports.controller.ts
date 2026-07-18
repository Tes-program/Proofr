import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import type {
  ProofOfRevenueReport,
  RevenueSummary,
} from '@proofr/shared-types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MerchantSelfGuard } from '../auth/guards/merchant-self.guard';
import { ReportsService } from './reports.service';

@Controller()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  /** Read-only — the dashboard polls this on every view, never generate(). */
  @Get('merchants/:merchantId/revenue-summary')
  @UseGuards(JwtAuthGuard, MerchantSelfGuard)
  async getRevenueSummary(
    @Param('merchantId') merchantId: string,
  ): Promise<RevenueSummary> {
    return this.reportsService.getRevenueSummary(merchantId);
  }

  @Post('merchants/:merchantId/reports')
  @UseGuards(JwtAuthGuard, MerchantSelfGuard)
  @HttpCode(HttpStatus.CREATED)
  async generate(
    @Param('merchantId') merchantId: string,
  ): Promise<ProofOfRevenueReport> {
    return this.reportsService.generate(merchantId);
  }

  /** Fully public and unauthenticated by design — this is what a lender opens. */
  @Get('reports/public/:shareToken')
  async getPublic(
    @Param('shareToken') shareToken: string,
  ): Promise<ProofOfRevenueReport> {
    return this.reportsService.getByShareToken(shareToken);
  }
}
