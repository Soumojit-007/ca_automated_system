
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.js";

import environment from "./environment.js";

// ==========================================
// DATABASE CONNECTION CONFIGURATION
// ==========================================

// Parse the MySQL connection URL from .env
const databaseUrl = new URL(environment.DATABASE_URL);

// Extract database credentials and connection details
const databaseConfig = {
  host: databaseUrl.hostname,
  port: Number(databaseUrl.port || 3306),

  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),

  database: decodeURIComponent(
    databaseUrl.pathname.replace(/^\/+/, "")
  ),

  // Connection pool configuration
  connectionLimit: 10,
  connectTimeout: 5000,
  idleTimeout: 300,
};

// Validate database configuration
if (
  !databaseConfig.host ||
  !databaseConfig.user ||
  !databaseConfig.database
) {
  throw new Error("Invalid MySQL database configuration.");
}

// ==========================================
// PRISMA MARIADB DRIVER ADAPTER
// ==========================================

const adapter = new PrismaMariaDb(databaseConfig);

// ==========================================
// PRISMA CLIENT INSTANCE
// ==========================================

export const prisma = new PrismaClient({
  adapter,
});

// ==========================================
// DATABASE CONNECTION FUNCTIONS
// ==========================================

export const connectDatabase = async () => {
  await prisma.$connect();

  console.log("MySQL database connected successfully.");
};

export const disconnectDatabase = async () => {
  await prisma.$disconnect();

  console.log("MySQL database connection closed.");
};
