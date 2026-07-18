import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { InvalidCredentialsException } from '../common/exceptions/domain-exceptions';
import { MerchantsService } from '../merchants/merchants.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let merchantsService: { findByEmailWithCredentials: jest.Mock };
  let jwtService: { signAsync: jest.Mock };

  const merchantId = new Types.ObjectId();

  beforeEach(async () => {
    merchantsService = { findByEmailWithCredentials: jest.fn() };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: MerchantsService, useValue: merchantsService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  it('logs in with correct credentials and returns a signed token', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    merchantsService.findByEmailWithCredentials.mockResolvedValue({
      _id: merchantId,
      passwordHash,
    });

    const result = await service.login({
      email: 'a@b.com',
      password: 'correct-password',
    });

    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.merchantId).toBe(merchantId.toHexString());
  });

  it('rejects a login for an email that does not exist', async () => {
    merchantsService.findByEmailWithCredentials.mockResolvedValue(null);

    await expect(
      service.login({ email: 'nobody@b.com', password: 'whatever' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsException);
  });

  it('rejects a login with the wrong password', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    merchantsService.findByEmailWithCredentials.mockResolvedValue({
      _id: merchantId,
      passwordHash,
    });

    await expect(
      service.login({ email: 'a@b.com', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsException);
  });
});
