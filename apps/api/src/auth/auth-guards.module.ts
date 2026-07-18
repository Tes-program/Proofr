import { Module } from '@nestjs/common';
import { AdminGuard } from './guards/admin.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { MerchantSelfGuard } from './guards/merchant-self.guard';
import { JwtConfigModule } from './jwt-config.module';
import { JwtStrategy } from './strategies/jwt.strategy';

/** Route-protection building blocks, importable by any feature module without pulling in AuthService/MerchantsModule. */
@Module({
  imports: [JwtConfigModule],
  providers: [JwtStrategy, JwtAuthGuard, MerchantSelfGuard, AdminGuard],
  exports: [JwtAuthGuard, MerchantSelfGuard, AdminGuard],
})
export class AuthGuardsModule {}
