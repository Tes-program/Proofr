/**
 * Wire shapes for Monnify's own API responses (auth + reserve-account). These
 * are internal to the Monnify client — never exported to the rest of the
 * app, which only ever sees the mapped domain shapes in
 * @proofr/shared-types.
 *
 * NOT YET VERIFIED against a live sandbox response — modeled from Monnify's
 * public API docs (https://developers.monnify.com/api). Confirm field names
 * against a real response before demo day; see the same caveat on
 * MonnifyWebhookPayloadSchema in packages/shared-types.
 */

export interface MonnifyAuthResponseBody {
  accessToken: string;
  expiresIn: number;
}

export interface MonnifyApiResponse<TBody> {
  requestSuccessful: boolean;
  responseMessage: string;
  responseCode: string;
  responseBody: TBody;
}

export interface MonnifyReservedBankAccount {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface MonnifyReserveAccountResponseBody {
  contractCode: string;
  accountReference: string;
  accountName: string;
  currencyCode: string;
  customerEmail: string;
  accounts: MonnifyReservedBankAccount[];
  status: string;
}

export interface ReserveAccountParams {
  accountReference: string;
  accountName: string;
  customerEmail: string;
  customerName: string;
  bvn?: string;
  nin?: string;
}
