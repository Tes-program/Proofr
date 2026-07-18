import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

/**
 * A static shared-secret header, not a full admin user/session system —
 * deliberately simplified for the hackathon timeline. See AGENTS.md's
 * "state the decision" rule: this is the one architectural shortcut in the
 * auth layer, and it protects only the internal admin portal, never
 * merchant- or lender-facing routes.
 */
const ADMIN_HEADER = 'x-admin-key';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const providedKey = request.headers[ADMIN_HEADER];
    const expectedKey = this.config.getOrThrow<string>('ADMIN_API_KEY');

    if (!providedKey || providedKey !== expectedKey) {
      throw new UnauthorizedException('Missing or invalid admin credentials.');
    }
    return true;
  }
}
