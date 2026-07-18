import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  LoginInputSchema,
  type LoginInput,
  type LoginResponse,
} from '@proofr/shared-types';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(LoginInputSchema)) input: LoginInput,
  ): Promise<LoginResponse> {
    return this.authService.login(input);
  }
}
