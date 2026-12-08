import * as Joi from 'joi';

export const environmentValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .required(),
  CORS_ORIGIN: Joi.string().min(1).default('http://localhost:3001'),
  SWAGGER_ENABLED: Joi.boolean().default(false),
  AUTH_COOKIE_SAME_SITE: Joi.string().valid('strict', 'lax', 'none').default('strict'),
  AUTH_ACCESS_TOKEN_SECRET: Joi.string()
    .min(32)
    .invalid('REPLACE_WITH_A_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS')
    .required(),
  AUTH_REFRESH_TOKEN_SECRET: Joi.string()
    .min(32)
    .invalid('REPLACE_WITH_A_DIFFERENT_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS')
    .required(),
  CLOUDINARY_CLOUD_NAME: Joi.string().trim().optional(),
  CLOUDINARY_API_KEY: Joi.string().trim().optional(),
  CLOUDINARY_API_SECRET: Joi.string().trim().optional(),
});
