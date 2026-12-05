
import {
  createDocument,
  getDocuments,
  getDocumentById,
  updateDocument,
} from "./document.service.js";

// 1. Upload and create a document.
export const create = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Please upload a document file.");
      error.statusCode = 400;
      throw error;
    }

    // The storage layer will attach this after saving the file.
    const storageKey = req.file.storageKey;

    if (!storageKey) {
      const error = new Error(
        "File storage has not generated a storage key."
      );
      error.statusCode = 500;
      throw error;
    }

    const document = await createDocument({
      ...req.body,

      // Never trust uploader identity from the frontend.
      uploadedBy: req.user.userId,

      // File information comes from the uploaded file.
      storageKey,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
    });

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully.",
      data: document,
    });
  } catch (error) {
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
