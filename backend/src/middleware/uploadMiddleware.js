
import multer from "multer";

// ==========================================
// ALLOWED DOCUMENT TYPES
// ==========================================

const allowedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

// ==========================================
// FILE FILTER
// ==========================================

const fileFilter = (req, file, callback) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    const error = new Error(
      "Unsupported file type. Upload PDF, JPEG, PNG, CSV, or XLSX files."
    );

    error.statusCode = 400;

    return callback(error);
  }

  callback(null, true);
};

// ==========================================
// MULTER CONFIGURATION
// ==========================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 20,
  },

  fileFilter,
});

// ==========================================
// DOCUMENT UPLOAD MIDDLEWARE
// ==========================================

export const uploadDocument = upload.single("document");
