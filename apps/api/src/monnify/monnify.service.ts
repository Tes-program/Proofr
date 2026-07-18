import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { MonnifyIntegrationException } from '../common/exceptions/domain-exceptions';
import type {
  MonnifyApiResponse,
  MonnifyAuthResponseBody,
  MonnifyReserveAccountResponseBody,
  ReserveAccountParams,
} from './monnify.types';

/** Refresh the cached token this many seconds before it actually expires. */
const TOKEN_REFRESH_BUFFER_SECONDS = 30;

interface CachedToken {
  accessToken: string;
  /** Epoch ms after which the token is considered stale and must be refreshed. */
  expiresAt: number;
}

@Injectable()
export class MonnifyService {
  private readonly logger = new Logger(MonnifyService.name);
  private cachedToken: CachedToken | null = null;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  private get baseUrl(): string {
    return this.config.getOrThrow<string>('MONNIFY_BASE_URL');
  }

  private get apiKey(): string {
    return this.config.getOrThrow<string>('MONNIFY_API_KEY');
  }

  private get secretKey(): string {
    return this.config.getOrThrow<string>('MONNIFY_SECRET_KEY');
  }

  private get contractCode(): string {
    return this.config.getOrThrow<string>('MONNIFY_CONTRACT_CODE');
  }

  /**
   * Returns a cached access token, transparently re-authenticating a few
   * seconds before Monnify's own expiry. Callers never see a token-expiry
   * concern.
   */
  async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAt > now) {
      return this.cachedToken.accessToken;
    }

    const credentials = Buffer.from(
      `${this.apiKey}:${this.secretKey}`,
    ).toString('base64');
    try {
      const response = await firstValueFrom(
        this.http.post<MonnifyApiResponse<MonnifyAuthResponseBody>>(
          `${this.baseUrl}/api/v1/auth/login`,
          {},
          { headers: { Authorization: `Basic ${credentials}` } },
        ),
      );

      const { accessToken, expiresIn } = response.data.responseBody;
      this.cachedToken = {
        accessToken,
        expiresAt: now + (expiresIn - TOKEN_REFRESH_BUFFER_SECONDS) * 1000,
      };
      return accessToken;
    } catch (error) {
      this.logger.error('Monnify authentication failed', errorContext(error));
      throw new MonnifyIntegrationException('authentication');
    }
  }

  /**
   * Reserves a virtual account for a merchant. BVN/NIN are passed straight
   * through here and are never independently verified — see AGENTS.md §2.
   */
  async reserveAccount(
    params: ReserveAccountParams,
  ): Promise<MonnifyReserveAccountResponseBody> {
    const accessToken = await this.getAccessToken();
    try {
      const response = await firstValueFrom(
        this.http.post<MonnifyApiResponse<MonnifyReserveAccountResponseBody>>(
          `${this.baseUrl}/api/v2/bank-transfer/reserved-accounts`,
          {
            accountReference: params.accountReference,
            accountName: params.accountName,
            currencyCode: 'NGN',
            contractCode: this.contractCode,
            customerEmail: params.customerEmail,
            customerName: params.customerName,
            getAllAvailableBanks: true,
            ...(params.bvn ? { bvn: params.bvn } : {}),
            ...(params.nin ? { nin: params.nin } : {}),
          },
          { headers: { Authorization: `Bearer ${accessToken}` } },
        ),
      );
      return response.data.responseBody;
    } catch (error) {
      this.logger.error(
        `Monnify reserve-account failed for accountReference=${params.accountReference}`,
        errorContext(error),
      );
      throw new MonnifyIntegrationException('reserve-account');
    }
  }
}

/** Extracts a safe, loggable summary from an axios error — never the raw error object (may carry request/response bodies with secrets). */
function errorContext(error: unknown): Record<string, unknown> {
  const axiosError = error as Partial<AxiosError>;
  return {
    message: axiosError?.message ?? 'unknown error',
    status: axiosError?.response?.status,
  };
}
