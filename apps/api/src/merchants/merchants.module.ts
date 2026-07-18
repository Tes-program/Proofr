import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthGuardsModule } from '../auth/auth-guards.module';
import { MonnifyModule } from '../monnify/monnify.module';
import { MerchantsController } from './merchants.controller';
import { MerchantsService } from './merchants.service';
import { MerchantEntity, MerchantSchema } from './schemas/merchant.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MerchantEntity.name, schema: MerchantSchema },
    ]),
    MonnifyModule,
    AuthGuardsModule,
  ],
  controllers: [MerchantsController],
  providers: [MerchantsService],
  exports: [MerchantsService],
})
export class MerchantsModule {}
