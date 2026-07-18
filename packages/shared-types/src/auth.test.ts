import { describe, expect, it } from 'vitest';
import { LoginInputSchema, LoginResponseSchema } from './auth';

describe('LoginInputSchema', () => {
  it('parses valid credentials', () => {
    expect(LoginInputSchema.parse({ email: 'a@b.com', password: 'x' })).toEqual({
      email: 'a@b.com',
      password: 'x',
    });
  });

  it('rejects an invalid email', () => {
    expect(() => LoginInputSchema.parse({ email: 'not-an-email', password: 'x' })).toThrow();
  });

  it('rejects an empty password', () => {
    expect(() => LoginInputSchema.parse({ email: 'a@b.com', password: '' })).toThrow();
  });
});

describe('LoginResponseSchema', () => {
  it('parses a valid login response', () => {
    expect(
      LoginResponseSchema.parse({ accessToken: 'jwt.token.here', merchantId: 'm1' }),
    ).toMatchObject({ merchantId: 'm1' });
  });
});
