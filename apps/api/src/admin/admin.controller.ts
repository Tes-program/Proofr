import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  PaginationQuerySchema,
  type FraudQueueEntry,
  type PaginatedResponse,
  type PaginationQuery,
} from '@proofr/shared-types';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('fraud-queue')
  async getFraudQueue(
    @Query(new ZodValidationPipe(PaginationQuerySchema))
    pagination: PaginationQuery,
  ): Promise<PaginatedResponse<FraudQueueEntry>> {
    return this.adminService.getFraudQueue(pagination);
  }
}
