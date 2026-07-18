import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MonnifyWebhookPayloadSchema } from '@proofr/shared-types';
import type { Request } from 'express';
import { InvalidWebhookSignatureException } from '../common/exceptions/domain-exceptions';
import {
  MONNIFY_SIGNATURE_HEADER,
  verifyMonnifySignature,
} from '../monnify/monnify-signature.util';
import { TransactionsService } from './transactions.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Signature is verified first, against the exact raw request body, before
   * any parsing or business logic runs — see AGENTS.md "API design".
   */
  @Post('monnify')
  @HttpCode(HttpStatus.OK)
  async handleMonnifyWebhook(
    @Headers(MONNIFY_SIGNATURE_HEADER) signature: string | undefined,
    @Req() request: RawBodyRequest<Request>,
  ): Promise<{ received: true }> {
    const rawBody = request.rawBody?.toString('utf8');
    if (!rawBody) {
      throw new InvalidWebhookSignatureException();
    }

    const isValid = verifyMonnifySignature(
      rawBody,
      signature,
      this.config.getOrThrow<string>('MONNIFY_SECRET_KEY'),
    );
    if (!isValid) {
      throw new InvalidWebhookSignatureException();
    }

    const payload = MonnifyWebhookPayloadSchema.parse(JSON.parse(rawBody));
    await this.transactionsService.ingestWebhook(payload);
    return { received: true };
  }
}
