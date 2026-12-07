import { prisma } from "../../config/database.js";

// Fields that can safely be returned to the API.
const documentSelect = {
  documentId: true,
  clientId: true,
  uploadedBy: true,
  documentName: true,
  documentType: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

// Version information returned by the API.
// The internal storageKey is deliberately excluded.
const versionSelect = {
  versionId: true,
  uploadedBy: true,
  versionNumber: true,
  mimeType: true,
  fileSize: true,
  ocrStatus: true,
  extractedText: true,
  ocrConfidence: true,
  hasOcrText: true,
  characterCount: true,
  wordCount: true,
  ocrProcessedAt: true,
  ocrError: true,
  changeNote: true,
  uploadedAt: true,
};

// Custom service error.
const createServiceError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Convert BigInt file sizes into strings.
// JSON.stringify cannot serialize BigInt directly.
const formatDocument = (document) => ({
  ...document,
  versions: document.versions?.map((version) => ({
    ...version,
    fileSize: version.fileSize.toString(),
  })),
});

// 1. Create a document with its initial version.
export const createDocument = async ({
  clientId,
  uploadedBy,
  documentName,
  documentType,
  description,
  storageKey,
  mimeType,
  fileSize,
}) => {
  try {
    const document = await prisma.document.create({
      data: {
        documentName,
        documentType,
        description: description || null,

        client: {
          connect: { clientId },
        },

        uploader: {
          connect: { userId: uploadedBy },
        },

        versions: {
          create: {
            versionNumber: 1,
            storageKey,
            mimeType,
            fileSize: BigInt(fileSize),

            ocrStatus: ["image/jpeg", "image/png"].includes(mimeType)
              ? "PENDING"
              : "SKIPPED",

            uploader: {
              connect: { userId: uploadedBy },
            },
          },
        },
      },

      select: {
        ...documentSelect,
        versions: {
          select: versionSelect,
          orderBy: {
            versionNumber: "desc",
          },
        },
      },
    });

    return formatDocument(document);
  } catch (error) {
    if (error.code === "P2003") {
      throw createServiceError(
        "The specified client or uploader does not exist.",
        400,
      );
    }

    if (error.code === "P2002") {
      throw createServiceError(
        "A document version with this information already exists.",
        409,
      );
    }

    throw error;
  }
};

// 2. Retrieve documents with filters and pagination.
export const getDocuments = async ({
  clientId,
  status,
  search,
  page = 1,
  limit = 10,
}) => {
  const where = {
    ...(clientId !== undefined && { clientId }),
    ...(status && { status }),

    ...(search && {
      OR: [
        {
          documentName: {
            contains: search,
          },
        },
        {
          documentType: {
            contains: search,
          },
        },
        {
          description: {
            contains: search,
          },
        },
      ],
    }),
  };

  const skip = (page - 1) * limit;

  const [documents, totalDocuments] = await prisma.$transaction([
    prisma.document.findMany({
      where,
      select: {
        ...documentSelect,
        versions: {
          select: versionSelect,
          orderBy: {
            versionNumber: "desc",
          },
          take: 1,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.document.count({ where }),
  ]);

  return {
    documents: documents.map(formatDocument),

    pagination: {
      currentPage: page,
      pageSize: limit,
      totalDocuments,
      totalPages: Math.ceil(totalDocuments / limit),
    },
  };
};

// 3. Retrieve one document with its complete version history.
export const getDocumentById = async (documentId) => {
  const document = await prisma.document.findUnique({
    where: { documentId },

    select: {
      ...documentSelect,

      versions: {
        select: versionSelect,
        orderBy: {
          versionNumber: "desc",
        },
      },
    },
  });

  if (!document) {
    throw createServiceError("Document not found.", 404);
  }

  return formatDocument(document);
};

// 4. Update document metadata.
export const updateDocument = async (documentId, updateData) => {
  try {
    const document = await prisma.document.update({
      where: { documentId },

      data: {
        ...(updateData.documentName !== undefined && {
          documentName: updateData.documentName,
        }),

        ...(updateData.documentType !== undefined && {
          documentType: updateData.documentType,
        }),

        ...(updateData.description !== undefined && {
          description: updateData.description,
        }),
      },

      select: documentSelect,
    });

    return document;
  } catch (error) {
    if (error.code === "P2025") {
      throw createServiceError("Document not found.", 404);
    }

    throw error;
  }
};

// 5. Save successfully extracted OCR results for a document version.
export const saveOcrResult = async ({
  versionId,
  extractedText,
  confidence,
  hasText,
  characterCount,
  wordCount,
  processedAt,
}) => {
  try {
    return await prisma.documentVersion.update({
      where: { versionId },

      data: {
        ocrStatus: "COMPLETED",
        extractedText,
        ocrConfidence: confidence,
        hasOcrText: hasText,
        characterCount,
        wordCount,
        ocrProcessedAt: processedAt ? new Date(processedAt) : new Date(),
        ocrError: null,
      },

      select: {
        versionId: true,
        ocrStatus: true,
        ocrConfidence: true,
        hasOcrText: true,
        characterCount: true,
        wordCount: true,
        ocrProcessedAt: true,
      },
    });
  } catch (error) {
    if (error.code === "P2025") {
      throw createServiceError("Document version not found.", 404);
    }

    throw error;
  }
};

// 6. Record an OCR processing failure.
export const markOcrFailed = async ({ versionId, error }) => {
  try {
    return await prisma.documentVersion.update({
      where: { versionId },

      data: {
        ocrStatus: "FAILED",
        ocrError: error || "OCR processing failed.",
        ocrProcessedAt: new Date(),
      },

      select: {
        versionId: true,
        ocrStatus: true,
        ocrError: true,
        ocrProcessedAt: true,
      },
    });
  } catch (updateError) {
    if (updateError.code === "P2025") {
      throw createServiceError("Document version not found.", 404);
    }

    throw updateError;
  }
};
