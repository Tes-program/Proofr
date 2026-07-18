import {
  LoginInputSchema,
  LoginResponseSchema,
  type LoginInput,
  type LoginResponse,
} from '@proofr/shared-types';
import { apiFetch } from './client';

export function login(input: LoginInput): Promise<LoginResponse> {
  LoginInputSchema.parse(input);
  return apiFetch('/auth/login', LoginResponseSchema, { method: 'POST', body: input });
}
