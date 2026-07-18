import type { ZodType } from 'zod';

const DEFAULT_API_URL = 'http://localhost:3001';

/**
 * Expo exposes env vars prefixed EXPO_PUBLIC_ to the client bundle. On a
 * physical device "localhost" refers to the device itself — set
 * EXPO_PUBLIC_API_URL to your machine's LAN IP for physical-device testing.
 */
export const API_BASE_URL = process.env['EXPO_PUBLIC_API_URL'] ?? DEFAULT_API_URL;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function messageForStatus(status: number): string {
  if (status === 400) return 'Some of the information provided was invalid.';
  if (status === 401) return 'Your session has expired. Please log in again.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'We could not find what you were looking for.';
  if (status === 409) return 'That email is already registered.';
  if (status >= 500) return 'Something went wrong on our end. Please try again shortly.';
  return 'Something went wrong. Please try again.';
}

interface ApiFetchOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  token?: string | null;
}

/**
 * Every API response is parsed with its shared Zod schema before the caller
 * ever sees it — never a raw JSON cast. Network failures, non-2xx statuses,
 * and unexpected response shapes all become a typed ApiError with a
 * user-safe message; nothing here leaks a raw error to a screen.
 */
export async function apiFetch<T>(
  path: string,
  schema: ZodType<T>,
  options: ApiFetchOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }

  if (!response.ok) {
    throw new ApiError(response.status, messageForStatus(response.status));
  }

  const json: unknown = await response.json();
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError(response.status, 'The server returned an unexpected response.');
  }
  return result.data;
}
