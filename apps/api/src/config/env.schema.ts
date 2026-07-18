import { z } from 'zod';

/**
 * Validated once at boot via ConfigModule.forRoot({ validate }). A missing or
 * malformed env var fails startup immediately instead of surfacing as a
 * confusing runtime error deep in a request handler.
 */
export const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  MONGODB_URI: z.string().min(1),

  MONNIFY_BASE_URL: z.string().url(),
  MONNIFY_API_KEY: z.string().min(1),
  MONNIFY_SECRET_KEY: z.string().min(1),
  MONNIFY_CONTRACT_CODE: z.string().min(1),

  APP_WEB_URL: z.string().url(),

  JWT_SECRET: z.string().min(1),
  /** Seconds, not a duration string — @nestjs/jwt's string form requires a branded `ms` type we can't validate through a plain env var. */
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(604_800),

  ADMIN_API_KEY: z.string().min(1),
});
export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(rawConfig: Record<string, unknown>): Env {
  const result = EnvSchema.safeParse(rawConfig);
  if (!result.success) {
    throw new Error(
      `Invalid environment configuration: ${result.error.message}`,
    );
  }
  return result.data;
}
