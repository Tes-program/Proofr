import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import type { JwtPayload } from '../auth.service';

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

/**
 * Must run after JwtAuthGuard. Ensures a merchant can only ever read or act on
 * their own :merchantId — never another merchant's data.
 */
@Injectable()
export class MerchantSelfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const requestedMerchantId =
      request.params['merchantId'] ?? request.params['id'];

    if (!requestedMerchantId || request.user.sub !== requestedMerchantId) {
      throw new ForbiddenException(
        'You may only access your own merchant account.',
      );
    }
    return true;
  }
}
