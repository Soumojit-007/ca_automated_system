
import { createWorker } from "tesseract.js";

import logger from "../../utils/logger.js";

// Supported image formats for OCR.
const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
];

// Reuse one OCR worker.
let workerPromise = null;

// Create the OCR worker on first use.
const getOCRWorker = async () => {
  if (!workerPromise) {
    workerPromise = createWorker("eng").catch((error) => {
      workerPromise = null;
      throw error;
    });
  }

  return workerPromise;
};

// Extract text from an uploaded document image.
export const extractTextFromImage = async (file) => {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    const error = new Error("A valid image buffer is required.");
    error.statusCode = 400;
    throw error;
  }

  if (!SUPPORTED_IMAGE_TYPES.includes(file.mimetype)) {
    const error = new Error(
      "OCR currently supports JPEG and PNG images only."
    );
    error.statusCode = 415;
    throw error;
  }

  try {
    const worker = await getOCRWorker();

    const { data } = await worker.recognize(file.buffer);

    const extractedText = data.text.trim();

    const wordCount = extractedText
      ? extractedText.split(/\s+/).length
      : 0;

    return {
      text: extractedText,
      confidence: Number(data.confidence.toFixed(2)),
      hasText: extractedText.length > 0,
      characterCount: extractedText.length,
      wordCount,
    };
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    logger.error("OCR extraction failed.", {
      error: error.message,
    });

    const ocrError = new Error(
      "Unable to extract text from the uploaded image."
    );

    ocrError.statusCode = 422;
    ocrError.cause = error;

    throw ocrError;
  }
};

// Gracefully terminate the OCR worker.
export const terminateOCRWorker = async () => {
  if (!workerPromise) {
    return;
  }

  const currentWorkerPromise = workerPromise;
  workerPromise = null;

  try {
    const worker = await currentWorkerPromise;
    await worker.terminate();

    logger.info("OCR worker terminated successfully.");
  } catch (error) {
    logger.error("Failed to terminate OCR worker.", {
      error: error.message,
    });
  }
};
