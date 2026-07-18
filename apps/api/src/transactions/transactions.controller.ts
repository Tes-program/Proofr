import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  PaginationQuerySchema,
  type PaginatedResponse,
  type PaginationQuery,
  type Transaction,
} from '@proofr/shared-types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MerchantSelfGuard } from '../auth/guards/merchant-self.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { TransactionsService } from './transactions.service';

@Controller('merchants/:merchantId/transactions')
@UseGuards(JwtAuthGuard, MerchantSelfGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  async list(
    @Param('merchantId') merchantId: string,
    @Query(new ZodValidationPipe(PaginationQuerySchema))
    pagination: PaginationQuery,
  ): Promise<PaginatedResponse<Transaction>> {
    return this.transactionsService.listForMerchant(merchantId, pagination);
  }
}
