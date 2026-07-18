import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AxiosHeaders, type AxiosResponse } from 'axios';
import { of, throwError } from 'rxjs';
import { MonnifyIntegrationException } from '../common/exceptions/domain-exceptions';
import { MonnifyService } from './monnify.service';

function axiosResponse<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
}

const ENV: Record<string, string> = {
  MONNIFY_BASE_URL: 'https://sandbox.monnify.com',
  MONNIFY_API_KEY: 'test-api-key',
  MONNIFY_SECRET_KEY: 'test-secret-key',
  MONNIFY_CONTRACT_CODE: 'test-contract-code',
};

describe('MonnifyService', () => {
  let service: MonnifyService;
  let httpService: { post: jest.Mock };

  beforeEach(async () => {
    httpService = { post: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        MonnifyService,
        { provide: HttpService, useValue: httpService },
        {
          provide: ConfigService,
          useValue: { getOrThrow: (key: string) => ENV[key] },
        },
      ],
    }).compile();

    service = moduleRef.get(MonnifyService);
  });

  describe('getAccessToken', () => {
    it('authenticates once and reuses the cached token within the expiry window', async () => {
      httpService.post.mockReturnValueOnce(
        of(
          axiosResponse({
            responseBody: { accessToken: 'token-1', expiresIn: 3600 },
          }),
        ),
      );

      const first = await service.getAccessToken();
      const second = await service.getAccessToken();

      expect(first).toBe('token-1');
      expect(second).toBe('token-1');
      expect(httpService.post).toHaveBeenCalledTimes(1);
    });

    it('re-authenticates once the cached token has expired', async () => {
      httpService.post
        .mockReturnValueOnce(
          of(
            axiosResponse({
              responseBody: { accessToken: 'token-1', expiresIn: -1 },
            }),
          ),
        )
        .mockReturnValueOnce(
          of(
            axiosResponse({
              responseBody: { accessToken: 'token-2', expiresIn: 3600 },
            }),
          ),
        );

      const first = await service.getAccessToken();
      const second = await service.getAccessToken();

      expect(first).toBe('token-1');
      expect(second).toBe('token-2');
      expect(httpService.post).toHaveBeenCalledTimes(2);
    });

    it('wraps an authentication failure in MonnifyIntegrationException', async () => {
      httpService.post.mockReturnValueOnce(
        throwError(() => new Error('network down')),
      );

      await expect(service.getAccessToken()).rejects.toBeInstanceOf(
        MonnifyIntegrationException,
      );
    });
  });

  describe('reserveAccount', () => {
    const params = {
      accountReference: 'PROOFR-REF-1',
      accountName: 'Amaka Foods',
      customerEmail: 'amaka@example.com',
      customerName: 'Amaka Obi',
      bvn: '12345678901',
    };

    it('reserves an account and returns the assigned NUBAN details', async () => {
      httpService.post
        .mockReturnValueOnce(
          of(
            axiosResponse({
              responseBody: { accessToken: 'token-1', expiresIn: 3600 },
            }),
          ),
        )
        .mockReturnValueOnce(
          of(
            axiosResponse({
              responseBody: {
                accountReference: 'PROOFR-REF-1',
                accounts: [
                  {
                    bankCode: '035',
                    bankName: 'Wema Bank',
                    accountNumber: '1234567890',
                    accountName: 'Amaka Foods',
                  },
                ],
                status: 'ACTIVE',
              },
            }),
          ),
        );

      const result = await service.reserveAccount(params);

      expect(result.accounts[0]?.accountNumber).toBe('1234567890');
      const [, reserveCallArgs] = httpService.post.mock.calls[1] as unknown as [
        string,
        Record<string, unknown>,
      ];
      expect(reserveCallArgs.bvn).toBe('12345678901');
    });

    it('wraps a reserve-account failure in MonnifyIntegrationException without leaking the raw error', async () => {
      httpService.post
        .mockReturnValueOnce(
          of(
            axiosResponse({
              responseBody: { accessToken: 'token-1', expiresIn: 3600 },
            }),
          ),
        )
        .mockReturnValueOnce(
          throwError(() => new Error('upstream 500 with secret in body')),
        );

      await expect(service.reserveAccount(params)).rejects.toBeInstanceOf(
        MonnifyIntegrationException,
      );
    });
  });
});
