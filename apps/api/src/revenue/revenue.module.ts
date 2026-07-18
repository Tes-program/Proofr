import { Module } from '@nestjs/common';
import { TransactionsModule } from '../transactions/transactions.module';
import { RevenueService } from './revenue.service';

@Module({
  imports: [TransactionsModule],
  providers: [RevenueService],
  exports: [RevenueService],
})
export class RevenueModule {}
