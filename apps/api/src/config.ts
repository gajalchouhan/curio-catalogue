import { z } from 'zod';
const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().default('0.0.0.0'),
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  CATALOG_SOURCE: z.enum(['live', 'fixture']).default('live'),
  CATALOG_TTL_MS: z.coerce.number().int().positive().default(300000),
  FEATURED_PRODUCT_IDS: z
    .string()
    .default('')
    .transform((value) => (value ? value.split(',').map((v) => Number(v.trim())) : []))
    .pipe(z.array(z.number().int().positive())),
  SMTP_HOST: z.string().default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SALES_EMAIL: z.email().default('sales@example.test'),
  FROM_EMAIL: z.string().min(1).default('Curio <catalogue@example.test>'),
});
export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  return envSchema.parse(env);
}
