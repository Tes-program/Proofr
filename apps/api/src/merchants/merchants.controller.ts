import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  MerchantRegistrationInputSchema,
  PaginationQuerySchema,
  type Merchant,
  type MerchantRegistrationInput,
  type PaginatedResponse,
  type PaginationQuery,
} from '@proofr/shared-types';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MerchantSelfGuard } from '../auth/guards/merchant-self.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { MerchantsService } from './merchants.service';

@Controller()
export class MerchantsController {
  constructor(private readonly merchantsService: MerchantsService) {}

  @Post('merchants/register')
  async register(
    @Body(new ZodValidationPipe(MerchantRegistrationInputSchema))
    input: MerchantRegistrationInput,
  ): Promise<Merchant> {
    return this.merchantsService.register(input);
  }

  @Get('merchants/:id')
  @UseGuards(JwtAuthGuard, MerchantSelfGuard)
  async findById(@Param('id') id: string): Promise<Merchant> {
    return this.merchantsService.findById(id);
  }

  @Get('merchants')
  @UseGuards(AdminGuard)
  async list(
    @Query(new ZodValidationPipe(PaginationQuerySchema))
    pagination: PaginationQuery,
  ): Promise<PaginatedResponse<Merchant>> {
    return this.merchantsService.list(pagination);
  }
}
