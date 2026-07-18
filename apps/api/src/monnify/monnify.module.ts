import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { MonnifyService } from './monnify.service';

@Module({
  imports: [HttpModule.register({ timeout: 10_000 })],
  providers: [MonnifyService],
  exports: [MonnifyService],
})
export class MonnifyModule {}
