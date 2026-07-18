import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { LoginInput, LoginResponse } from '@proofr/shared-types';
import * as bcrypt from 'bcryptjs';
import { InvalidCredentialsException } from '../common/exceptions/domain-exceptions';
import { MerchantsService } from '../merchants/merchants.service';

export interface JwtPayload {
  sub: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly merchantsService: MerchantsService,
    private readonly jwtService: JwtService,
  ) {}

  async login(input: LoginInput): Promise<LoginResponse> {
    const merchant = await this.merchantsService.findByEmailWithCredentials(
      input.email,
    );
    if (!merchant) {
      throw new InvalidCredentialsException();
    }

    const passwordMatches = await bcrypt.compare(
      input.password,
      merchant.passwordHash,
    );
    if (!passwordMatches) {
      throw new InvalidCredentialsException();
    }

    const merchantId = merchant._id.toHexString();
    const payload: JwtPayload = { sub: merchantId };
    return {
      accessToken: await this.jwtService.signAsync(payload),
      merchantId,
    };
  }
}
