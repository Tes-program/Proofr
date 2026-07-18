import {
  MerchantRegistrationInputSchema,
  MerchantSchema,
  type Merchant,
  type MerchantRegistrationInput,
} from '@proofr/shared-types';
import { apiFetch } from './client';

export function registerMerchant(input: MerchantRegistrationInput): Promise<Merchant> {
  MerchantRegistrationInputSchema.parse(input);
  return apiFetch('/merchants/register', MerchantSchema, { method: 'POST', body: input });
}

export function getMerchant(merchantId: string, token: string): Promise<Merchant> {
  return apiFetch(`/merchants/${merchantId}`, MerchantSchema, { token });
}
