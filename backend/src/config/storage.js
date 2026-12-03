
import fs from "node:fs/promises";
import path from "node:path";

import environment from "./environment.js";

// ==========================================
// STORAGE CONFIGURATION
// ==========================================

const storageProvider = environment.STORAGE_PROVIDER;

const localStoragePath = path.resolve(
  process.cwd(),
  environment.LOCAL_STORAGE_PATH
);

// ==========================================
// STORAGE INITIALIZATION
// ==========================================

export const initializeStorage = async () => {
  if (storageProvider === "local") {
    await fs.mkdir(localStoragePath, {
      recursive: true,
    });

    console.log("Local file storage initialized.");
    return;
  }

  if (storageProvider === "s3") {
    // Cloud storage integration will be implemented later.
    throw new Error(
      "S3 storage is not configured yet."
    );
  }

  throw new Error(
    `Unsupported storage provider: ${storageProvider}`
  );
};

// ==========================================
// GET STORAGE PATH
// ==========================================

export const getStoragePath = (fileName) => {
  if (storageProvider !== "local") {
    throw new Error(
      "Local storage paths are only available with local storage."
    );
  }

  if (
    typeof fileName !== "string" ||
    !fileName.trim() ||
    path.isAbsolute(fileName) ||
    fileName.includes("/") ||
    fileName.includes("\\") ||
    fileName === "." ||
    fileName === ".."
  ) {
    throw new Error("Invalid storage file name.");
  }

  return path.join(localStoragePath, fileName);
};

// ==========================================
// STORAGE CONFIGURATION EXPORT
// ==========================================

export const storageConfig = Object.freeze({
  provider: storageProvider,
  localStoragePath,
});
