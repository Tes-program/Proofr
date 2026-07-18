import { Module } from '@nestjs/common';
import { FraudRulesService } from './fraud-rules.service';

@Module({
  providers: [FraudRulesService],
  exports: [FraudRulesService],
})
export class FraudModule {}
