import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

/**
 * Every thrown-by-us exception in this file is a typed HttpException subclass
 * with a safe, user-facing message. Nothing here leaks a raw Mongo driver
 * error, an axios error body, or a stack trace — see AGENTS.md "Error
 * handling".
 */

export class DuplicateMerchantEmailException extends ConflictException {
  constructor(email: string) {
    super(`A merchant with email "${email}" is already registered.`);
  }
}

export class MerchantNotFoundException extends NotFoundException {
  constructor(merchantId: string) {
    super(`No merchant found with id "${merchantId}".`);
  }
}

export class InvalidCredentialsException extends UnauthorizedException {
  constructor() {
    super('Invalid email or password.');
  }
}

export class InvalidWebhookSignatureException extends UnauthorizedException {
  constructor() {
    super('Webhook signature verification failed.');
  }
}

export class UnknownReservedAccountException extends NotFoundException {
  constructor(accountReference: string) {
    super(
      `No merchant is associated with account reference "${accountReference}".`,
    );
  }
}

export class ReportNotFoundException extends NotFoundException {
  constructor(shareToken: string) {
    // shareToken is a random opaque string, safe to echo back — it is not PII.
    super(`No report found for share token "${shareToken}".`);
  }
}

/**
 * Wraps any failure talking to Monnify (network error, non-2xx response,
 * unexpected payload shape) so controllers never leak a raw axios error.
 */
export class MonnifyIntegrationException extends InternalServerErrorException {
  constructor(operation: string) {
    super(
      `Monnify request failed during "${operation}". Please try again shortly.`,
    );
  }
}
