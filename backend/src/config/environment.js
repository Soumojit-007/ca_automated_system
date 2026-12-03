
import "dotenv/config";

// ==========================================
// REQUIRED ENVIRONMENT VARIABLES
// ==========================================

const requiredVariables = [
  "DATABASE_URL",
  "JWT_SECRET",
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(
      `Missing required environment variable: ${variable}`
    );
  }
}

// ==========================================
// APPLICATION CONFIGURATION
// ==========================================

const PORT = Number(process.env.PORT || 5000);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid port between 1 and 65535.");
}

// ==========================================
// CENTRAL ENVIRONMENT CONFIGURATION
// ==========================================

const environment = {
  // Application
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT,
  APP_NAME: process.env.APP_NAME || "CA_ACCOUNTING_BACKEND",
  API_VERSION: process.env.API_VERSION || "v1",

  // Database
  DATABASE_URL: process.env.DATABASE_URL,

  // Redis
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",

  // RabbitMQ
  RABBITMQ_URL:
    process.env.RABBITMQ_URL || "amqp://localhost:5672",

  // Authentication
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "",
  JWT_REFRESH_EXPIRES_IN:
    process.env.JWT_REFRESH_EXPIRES_IN || "7d",

  // Password security
  BCRYPT_SALT_ROUNDS: Number(
    process.env.BCRYPT_SALT_ROUNDS || 12
  ),

  // Storage
  STORAGE_PROVIDER: process.env.STORAGE_PROVIDER || "local",
  STORAGE_BUCKET: process.env.STORAGE_BUCKET || "",
  STORAGE_REGION: process.env.STORAGE_REGION || "",
  STORAGE_ACCESS_KEY: process.env.STORAGE_ACCESS_KEY || "",
  STORAGE_SECRET_KEY: process.env.STORAGE_SECRET_KEY || "",
  STORAGE_ENDPOINT: process.env.STORAGE_ENDPOINT || "",
  LOCAL_STORAGE_PATH:
    process.env.LOCAL_STORAGE_PATH || "./uploads",

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || "debug",

  // CORS
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:3000",

  // Email
  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASSWORD: process.env.SMTP_PASSWORD || "",
  SMTP_FROM: process.env.SMTP_FROM || "",

  // SMS
  SMS_PROVIDER: process.env.SMS_PROVIDER || "",
  SMS_API_KEY: process.env.SMS_API_KEY || "",
  SMS_SENDER_ID: process.env.SMS_SENDER_ID || "",
};

// ==========================================
// CONFIGURATION VALIDATION
// ==========================================

if (environment.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters.");
}

if (
  !Number.isInteger(environment.BCRYPT_SALT_ROUNDS) ||
  environment.BCRYPT_SALT_ROUNDS < 10 ||
  environment.BCRYPT_SALT_ROUNDS > 15
) {
  throw new Error("BCRYPT_SALT_ROUNDS must be between 10 and 15.");
}

if (
  !Number.isInteger(environment.SMTP_PORT) ||
  environment.SMTP_PORT < 1 ||
  environment.SMTP_PORT > 65535
) {
  throw new Error("SMTP_PORT must be a valid port number.");
}

export default Object.freeze(environment);
