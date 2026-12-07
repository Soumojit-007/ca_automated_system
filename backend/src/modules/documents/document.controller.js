
import {
  createDocument,
  getDocuments,
  getDocumentById,
  updateDocument,
} from "./document.service.js";

import { storeUploadedFile, removeStoredFile } from "../../storage/file.service.js";
import { publishOcrJob } from "../../queues/producers/ocr.producer.js";
import logger from "../../utils/logger.js";

// 1. Upload and create a document.
export const create = async (req, res, next) => {
  let storedFile = null;
  let databaseSaved = false;

  try {
    if (!req.file) {
      const error = new Error("Please upload a document file.");
      error.statusCode = 400;
      throw error;
    }

    // Validate and physically store the uploaded file.
    storedFile = await storeUploadedFile(req.file);

    // Save document metadata and its initial version.
    const document = await createDocument({
      ...req.body,
      uploadedBy: req.user.userId,
      storageKey: storedFile.storageKey,
      mimeType: storedFile.mimeType,
      fileSize: storedFile.fileSize,
    });

    databaseSaved = true;

    // Publish OCR job after successful database persistence.
    let ocrQueued = false;
    try {
  const initialVersion = document.versions?.[0];

  if (!initialVersion?.versionId) {
    throw new Error(
      "Initial document version ID was not returned."
    );
  }

  if (initialVersion.ocrStatus === "PENDING") {
    const result = await publishOcrJob({
      documentId: document.documentId,
      versionId: initialVersion.versionId,
      storageKey: storedFile.storageKey,
      mimeType: storedFile.mimeType,
    });

    ocrQueued = result.published;

    if (!ocrQueued) {
      logger.warn("OCR job encountered publisher backpressure.", {
        documentId: document.documentId,
        jobId: result.jobId,
      });
    }
  } else {
    logger.info("OCR skipped for unsupported document type.", {
      documentId: document.documentId,
      versionId: initialVersion.versionId,
      mimeType: storedFile.mimeType,
    });
  }
} catch (error) {
  logger.error("Failed to publish document OCR job.", {
    documentId: document.documentId,
    error: error.message,
  });
}

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully.",
      data: document,
      processing: {
        ocrQueued,
      },
    });
  } catch (error) {
    // If database persistence failed, remove the orphaned file.
    if (storedFile && !databaseSaved) {
      try {
        await removeStoredFile(storedFile.storageKey);
      } catch (cleanupError) {
        logger.error("Failed to clean up uploaded file.", {
          storageKey: storedFile.storageKey,
          error: cleanupError.message,
        });
      }
    }

    next(error);
  }
};

// 2. Retrieve all documents.
export const getAll = async (req, res, next) => {
  try {
    const result = await getDocuments(req.query);

    return res.status(200).json({
      success: true,
      message: "Documents retrieved successfully.",
      data: result.documents,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Retrieve a document by ID.
export const getById = async (req, res, next) => {
  try {
    const document = await getDocumentById(
      req.params.documentId
    );

    return res.status(200).json({
      success: true,
      message: "Document retrieved successfully.",
      data: document,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update document metadata.
export const update = async (req, res, next) => {
  try {
    const document = await updateDocument(
      req.params.documentId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Document updated successfully.",
      data: document,
    });
  } catch (error) {
    next(error);
  }
};
