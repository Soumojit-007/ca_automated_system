import app from "./app.js";

import environment from "./config/environment.js";
import logger from "./utils/logger.js";

import { connectDatabase, disconnectDatabase } from "./config/database.js";

import { connectRedis, disconnectRedis } from "./config/redis.js";

import { connectRabbitMQ, disconnectRabbitMQ } from "./config/rabbitmq.js";

import { initializeStorage } from "./config/storage.js";

import { startOcrConsumer } from "./queues/consumers/ocr.consumer.js";
import { processOcrJob } from "./workers/ocr.worker.js";
import { terminateOCRWorker } from "./modules/documents/document.ocr.js";
import { startNotificationConsumer } from "./queues/consumers/notification.consumer.js";
import { processNotificationJob } from "./modules/notifications/notification.processor.js";
import { startReportConsumer } from "./queues/consumers/report.consumer.js";
import { processReportJob } from "./modules/reports/report.processor.js";
let server;

let databaseConnected = false;
let redisConnected = false;
let rabbitMQConnected = false;

let ocrConsumer = null;
let notificationConsumer = null;
let isShuttingDown = false;
let reportConsumer = null;
// Start the HTTP server.
const startHttpServer = () => {
  return new Promise((resolve, reject) => {
    const httpServer = app.listen(environment.PORT);

    httpServer.once("listening", () => {
      resolve(httpServer);
    });

    httpServer.once("error", reject);
  });
};

// Execute cleanup without preventing other cleanup operations.
const runShutdownStep = async (description, operation) => {
  try {
    await operation();
    logger.info(`${description} completed.`);
  } catch (error) {
    process.exitCode = 1;

    logger.error(`${description} failed.`, {
      error: error.message,
    });
  }
};

// Start application infrastructure and background consumers.
const startServer = async () => {
  try {
    logger.info("Starting application infrastructure...");

    // 1. Connect to MySQL through Prisma.
    await connectDatabase();
    databaseConnected = true;

    // 2. Connect to Redis.
    await connectRedis();
    redisConnected = true;

    // 3. Connect to RabbitMQ.
    await connectRabbitMQ();
    rabbitMQConnected = true;

    // 4. Initialize file storage.
    await initializeStorage();

    // 5. Start the OCR consumer.
    ocrConsumer = await startOcrConsumer({
      processOcrJob,
      prefetch: 1,
    });

    notificationConsumer = await startNotificationConsumer({
      processNotificationJob,
      prefetch: 1,
    });
    reportConsumer = await startReportConsumer({
        processReportJob,
        prefetch:1
    })

    // 6. Start the HTTP server.
    server = await startHttpServer();

    logger.info("Application server started successfully", {
      app: environment.APP_NAME,
      environment: environment.NODE_ENV,
      port: environment.PORT,
      apiVersion: environment.API_VERSION,
    });
  } catch (error) {
    logger.error("Application startup failed", {
      error: error.message,
    });

    process.exitCode = 1;

    await shutdownServer("STARTUP_FAILURE");
  }
};

// Gracefully shut down the application.
const shutdownServer = async (signal = "MANUAL") => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.info("Application shutdown initiated", { signal });

  // 1. Stop accepting new HTTP requests.
  if (server) {
    await runShutdownStep("HTTP server shutdown", async () => {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      server = null;
    });
  }

  // 2. Stop consuming new OCR jobs.
  if (ocrConsumer) {
    await runShutdownStep("OCR consumer shutdown", async () => {
      await ocrConsumer.stop();
      ocrConsumer = null;
    });
  }

  if (notificationConsumer) {
    await runShutdownStep("Notification consumer shutdown", async () => {
      await notificationConsumer.stop();
      notificationConsumer = null;
    });
  }

  if(reportConsumer){
    await runShutdownStep("Report consumer shutdown" ,async() =>{
        await reportConsumer.stop();
        reportConsumer = null
    })
  }
  // 3. Terminate the Tesseract worker.
  await runShutdownStep("OCR engine shutdown", terminateOCRWorker);

  // 4. Disconnect RabbitMQ.
  if (rabbitMQConnected) {
    await runShutdownStep("RabbitMQ shutdown", async () => {
      await disconnectRabbitMQ();
      rabbitMQConnected = false;
    });
  }

  // 5. Disconnect Redis.
  if (redisConnected) {
    await runShutdownStep("Redis shutdown", async () => {
      await disconnectRedis();
      redisConnected = false;
    });
  }

  // 6. Disconnect MySQL.
  if (databaseConnected) {
    await runShutdownStep("Database shutdown", async () => {
      await disconnectDatabase();
      databaseConnected = false;
    });
  }

  logger.info("Application shutdown completed.");
};

// Handle operating system shutdown signals.
process.on("SIGINT", () => {
  void shutdownServer("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdownServer("SIGTERM");
});

// Handle unexpected application errors.
process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", {
    error: reason instanceof Error ? reason.message : String(reason),
  });

  void shutdownServer("UNHANDLED_REJECTION");
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", {
    error: error.message,
    stack: error.stack,
  });

  void shutdownServer("UNCAUGHT_EXCEPTION");
});

// Start the application.
void startServer();

export { startServer, shutdownServer };
