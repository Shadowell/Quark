import 'dotenv/config';
import { z } from 'zod';

const thinkingLevelSchema = z.enum(['minimal', 'low', 'medium', 'high', 'xhigh']);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  APP_BASE_URL: z.string().url().default('http://localhost:3001'),
  PUBLISH_BASE_DOMAIN: z.string().trim().min(1).default('quark.notenap.com'),
  PUBLISH_PROTOCOL: z.enum(['http', 'https']).default('https'),
  PUBLISH_SERVER_IP: z.string().trim().min(1).default('203.0.113.10'),

  GEMINI_API_KEY: z.string().default(''),
  DEFAULT_MODEL: z.string().min(1).default('gemini-helium'),
  DEFAULT_THINKING_LEVEL: thinkingLevelSchema.default('medium'),
  ENABLED_GEMINI_MODELS: z.string().default('gemini-helium'),

  JWT_SECRET: z.string().min(16).default('dev-only-jwt-secret-change-in-production-32bytes'),
  ENCRYPTION_KEY: z.string().min(16).default('dev-only-encryption-key-change-in-prod-32b'),

  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://quark:quark_dev_password@localhost:5432/quark'),

  GUEST_FREE_QUOTA_USD: z.coerce.number().nonnegative().default(10.0),
  REGISTERED_BONUS_USD: z.coerce.number().nonnegative().default(20.0),
  BILLING_MULTIPLIER: z.coerce.number().positive().default(1.0),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCacheForTest(): void {
  cachedEnv = null;
}

export const isProd = () => getEnv().NODE_ENV === 'production';
