import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthGuardsModule } from '../auth/auth-guards.module';
import { FraudModule } from '../fraud/fraud.module';
import { MerchantsModule } from '../merchants/merchants.module';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';
import { WebhooksController } from './webhooks.controller';
import {
  TransactionEntity,
  TransactionSchema,
} from './schemas/transaction.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TransactionEntity.name, schema: TransactionSchema },
    ]),
    MerchantsModule,
    FraudModule,
    AuthGuardsModule,
  ],
  controllers: [WebhooksController, TransactionsController],
  providers: [TransactionsService],
  exports: [TransactionsService],
})
export class TransactionsModule {}
