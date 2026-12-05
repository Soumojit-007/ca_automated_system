
import { createWorker } from "tesseract.js";

// Supported image formats for OCR.
const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
];

// Reuse one OCR worker instead of initializing it
// every time a document is uploaded.
let workerPromise = null;

// Create the OCR worker when it is first required.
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
  // Check whether a file was provided.
  if (!file || !file.buffer) {
    const error = new Error("No image file was provided.");
    error.statusCode = 400;
    throw error;
  }

  // Check supported image formats.
  if (!SUPPORTED_IMAGE_TYPES.includes(file.mimetype)) {
    const error = new Error(
      "OCR currently supports JPEG and PNG images only."
    );
    error.statusCode = 415;
    throw error;
  }

  try {
    const worker = await getOCRWorker();

    // Perform OCR on the image buffer.
    const { data } = await worker.recognize(file.buffer);

    const extractedText = data.text.trim();

    return {
      text: extractedText,
      confidence: Number(data.confidence.toFixed(2)),
      hasText: extractedText.length > 0,
      characterCount: extractedText.length,
    };
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    const ocrError = new Error(
      "Unable to extract text from the uploaded image."
    );

    ocrError.statusCode = 422;
    ocrError.cause = error;

    throw ocrError;
  }
};

// Gracefully terminate the OCR worker during shutdown.
export const terminateOCRWorker = async () => {
  if (!workerPromise) {
    return;
  }

  const currentWorkerPromise = workerPromise;
  workerPromise = null;

  try {
    const worker = await currentWorkerPromise;
    await worker.terminate();
  } catch (error) {
    console.error("Failed to terminate OCR worker:", error.message);
  }
};
