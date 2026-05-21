import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  LOG_LEVEL: Joi.string()
    .valid('error', 'warn', 'info', 'debug')
    .default('info'),
  DATABASE_PATH: Joi.string().default('./data/timeoff.db'),
  HCM_BASE_URL: Joi.string().default('http://localhost:3000/mock-hcm'),
  HCM_API_KEY: Joi.string().default('mock-key'),
  HCM_TIMEOUT_MS: Joi.number().default(5000),
  HCM_MAX_RETRIES: Joi.number().default(3),
  CORRELATION_ID_HEADER: Joi.string().default('x-correlation-id'),
  IDEMPOTENCY_KEY_HEADER: Joi.string().default('idempotency-key'),
  PROMETHEUS_ENABLED: Joi.boolean().default(true),
  REQUEST_TIMEOUT_MS: Joi.number().default(30000),
});
