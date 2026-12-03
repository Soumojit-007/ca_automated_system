
import amqp from "amqplib";
import environment from "./environment.js";

// ==========================================
// RABBITMQ CONNECTION VARIABLES
// ==========================================

let connection = null;
let channel = null;

// ==========================================
// RABBITMQ CONNECTION
// ==========================================

export const connectRabbitMQ = async () => {
  // Prevent duplicate connections
  if (connection && channel) {
    return channel;
  }

  try {
    connection = await amqp.connect(environment.RABBITMQ_URL);

    // Create a channel for publishing and consuming messages
    channel = await connection.createChannel();

    console.log("RabbitMQ connected successfully.");

    // Handle connection errors
    connection.on("error", (error) => {
      console.error("RabbitMQ connection error:", error.message);
    });

    // Handle unexpected connection closure
    connection.on("close", () => {
      console.warn("RabbitMQ connection closed.");

      connection = null;
      channel = null;
    });

    return channel;
  } catch (error) {
    connection = null;
    channel = null;

    console.error("RabbitMQ connection failed:", error.message);

    throw error;
  }
};

// ==========================================
// GET RABBITMQ CHANNEL
// ==========================================

export const getRabbitMQChannel = () => {
  if (!channel) {
    throw new Error(
      "RabbitMQ channel is not initialized. Connect to RabbitMQ first."
    );
  }

  return channel;
};

// ==========================================
// DISCONNECT RABBITMQ
// ==========================================

export const disconnectRabbitMQ = async () => {
  try {
    if (channel) {
      await channel.close();
      channel = null;
    }

    if (connection) {
      await connection.close();
      connection = null;
    }

    console.log("RabbitMQ connection closed successfully.");
  } catch (error) {
    console.error(
      "Error while closing RabbitMQ connection:",
      error.message
    );

    throw error;
  }
};
