

import { createClient } from "redis";
import environment from "./environment.js";

// ==========================================
// REDIS CLIENT CONFIGURATION
// ==========================================

export const redisClient = createClient({
  url: environment.REDIS_URL,

  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error("Redis: Maximum reconnection attempts reached.");
        return new Error("Redis reconnection limit exceeded.");
      }

      // Exponential backoff, capped at 5 seconds
      return Math.min(retries * 500, 5000);
    },
  },
});

// ==========================================
// REDIS EVENT LISTENERS
// ==========================================

redisClient.on("connect", () => {
  console.log("Redis connection established.");
});

redisClient.on("ready", () => {
  console.log("Redis client is ready.");
});

redisClient.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

redisClient.on("reconnecting", () => {
  console.log("Redis reconnecting...");
});

redisClient.on("end", () => {
  console.log("Redis connection closed.");
});

// ==========================================
// CONNECTION FUNCTIONS
// ==========================================

export const connectRedis = async () => {
  if (redisClient.isOpen) {
    return;
  }

  await redisClient.connect();
};

export const disconnectRedis = async () => {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
};
