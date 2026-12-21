"use strict";

const path = require("path");

/**
 * Chargement et validation des variables d'environnement.
 * Échec immédiat (fail-fast) si la configuration est invalide.
 */
require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
  quiet: true,
});
const Joi = require("joi");

const schema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "test", "production")
    .default("development"),
  HOST: Joi.string().default("0.0.0.0"),
  PORT: Joi.number().port().default(5000),
  TRUST_PROXY: Joi.boolean().default(false),

  DATABASE_URL: Joi.string()
    .uri({ scheme: ["postgresql", "postgres"] })
    .required(),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_ISSUER: Joi.string().default("protek_apis"),
  JWT_AUDIENCE: Joi.string().default("protek_clients"),
  JWT_TTL_SECONDS: Joi.number().integer().positive().default(900),
  REFRESH_TTL_DAY: Joi.number().integer().positive().default(30),
  BCRYPTROUNDS: Joi.number().integer().min(10).max(15).default(12),

  // Liste d'origines séparées
  CORS_ORIGINS: Joi.string().required(),
  BODY_LIMIT: Joi.string().default("1mb"),

  RATE_LIMIT_WINDOW_MS: Joi.number()
    .integer()
    .positive()
    .default(15 * 60 * 1000),
  RATE_LIMIT_MAX: Joi.number().integer().positive().default(300),

  LOG_LEVEL: Joi.string()
    .valid("fatal", "error", "warn", "info", "debug", "trace", "silent")
    .default("info"),

  DB_CONNECT_RETRIES: Joi.number().integer().min(1).max(20).default(5),
  DB_CONNECT_RETRY_DELAY_MS: Joi.number().integer().min(100).default(2000),

  SWAGGER_ENABLED: Joi.boolean().default(false),
  API_PUBLIC_URL: Joi.string().uri().default("http://localhost:5000"),
  PROTEK_ADMIN_KEY: Joi.string().min(32).optional(),
}).unknown(true); // tolère les variables système

const { value, error } = schema.validate(process.env, { abortEarly: false });

if (error) {
  const details = error.details.map((d) => `  - ${d.message}`).join("\n");
  console.error(`[ENV] Configuration invalide :\n${details}`);
  process.exit(1);
}

const env = Object.freeze({
  nodeEnv: value.NODE_ENV,
  isProd: value.NODE_ENV === "production",
  isTest: value.NODE_ENV === "test",
  host: value.HOST,
  port: value.PORT,
  trustProxy: value.TRUST_PROXY,
  databaseUrl: value.DATABASE_URL,
  corsOrigins: value.CORS_ORIGINS.split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  bodyLimit: value.BODY_LIMIT,
  rateLimit: Object.freeze({
    windowMs: value.RATE_LIMIT_WINDOW_MS,
    max: value.RATE_LIMIT_MAX,
  }),
  logLevel: value.LOG_LEVEL,
  swaggerEnabled: value.SWAGGER_ENABLED,
  apiPublicUrl: value.API_PUBLIC_URL,
  protekAdminKey: value.PROTEK_ADMIN_KEY,

  db: Object.freeze({
    url: value.DATABASE_URL,
    connectRetries: value.DB_CONNECT_RETRIES,
    connectRetryDelayMs: value.DB_CONNECT_RETRY_DELAY_MS,
  }),
});

module.exports = { env };
