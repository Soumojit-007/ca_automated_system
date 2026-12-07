
import {
  retrieveStoredFile,
} from "../storage/file.service.js";

import {
  extractTextFromImage,
} from "../modules/documents/document.ocr.js";

import logger from "../utils/logger.js";

// Process a single OCR job.
export const processOcrJob = async (job) => {
  const {
    jobId,
    documentId,
    versionId,
    storageKey,
    mimeType,
  } = job;

  logger.info("OCR worker started", {
    jobId,
    documentId,
    versionId,
  });

  try {
    // Retrieve the stored document.
    const file = await retrieveStoredFile(storageKey);

    if (!file || !Buffer.isBuffer(file.buffer)) {
      throw new Error("Unable to retrieve the document from storage.");
    }

    // Current OCR implementation supports JPEG and PNG images.
    const supportedMimeTypes = [
      "image/jpeg",
      "image/png",
    ];

    if (!supportedMimeTypes.includes(mimeType)) {
      throw new Error(
        `OCR does not currently support the MIME type: ${mimeType}`
      );
    }

    // Extract text from the document image.
    const ocrResult = await extractTextFromImage({
        buffer: file.buffer,
        mimetype: mimeType,
    });

    const result = {
      jobId,
      documentId,
      versionId,
      extractedText: ocrResult.text,
      confidence: ocrResult.confidence,
      hasText: ocrResult.hasText,
      wordCount: ocrResult.wordCount,
      processedAt: new Date().toISOString(),
    };

    logger.info("OCR processing completed", {
      jobId,
      documentId,
      versionId,
      wordCount: result.wordCount,
      confidence: result.confidence,
    });

    return result;
  } catch (error) {
    logger.error("OCR worker failed", {
      jobId,
      documentId,
      versionId,
      error: error.message,
    });

    throw error;
  }
};
