
import { prisma } from "../../config/database.js";

// ==========================================
// PUBLIC CLIENT FIELDS
// ==========================================

const publicClientFields = {
  clientId: true,
  userId: true,
  clientName: true,
  pan: true,
  gstin: true,
  contact: true,
  createdAt: true,
  updatedAt: true,
};

// ==========================================
// CUSTOM SERVICE ERROR
// ==========================================

const createServiceError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ==========================================
// NORMALIZE OPTIONAL FIELDS
// ==========================================

const normalizeClientData = (data) => ({
  ...data,
  ...(data.pan !== undefined && {
    pan: data.pan === "" ? null : data.pan,
  }),
  ...(data.gstin !== undefined && {
    gstin: data.gstin === "" ? null : data.gstin,
  }),
  ...(data.contact !== undefined && {
    contact: data.contact === "" ? null : data.contact,
  }),
});

// ==========================================
// CREATE CLIENT
// ==========================================

export const createClient = async (clientData) => {
  const normalizedData = normalizeClientData(clientData);

  try {
    return await prisma.client.create({
      data: normalizedData,
      select: publicClientFields,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw createServiceError(
        "A client with this PAN, GSTIN, or user account already exists.",
        409
      );
    }

    if (error.code === "P2003") {
      throw createServiceError(
        "The linked user account does not exist.",
        400
      );
    }

    throw error;
  }
};

// ==========================================
// GET ALL CLIENTS
// ==========================================

export const getClients = async ({
  search,
  page = 1,
  limit = 10,
}) => {
  const where = search
    ? {
        OR: [
          {
            clientName: {
              contains: search,
            },
          },
          {
            pan: {
              contains: search,
            },
          },
          {
            gstin: {
              contains: search,
            },
          },
        ],
      }
    : {};

  const skip = (page - 1) * limit;

  const [clients, totalClients] = await prisma.$transaction([
    prisma.client.findMany({
      where,
      select: publicClientFields,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.client.count({ where }),
  ]);

  return {
    clients,
    pagination: {
      currentPage: page,
      pageSize: limit,
      totalClients,
      totalPages: Math.ceil(totalClients / limit),
    },
  };
};

// ==========================================
// GET CLIENT BY ID
// ==========================================

export const getClientById = async (clientId) => {
  const client = await prisma.client.findUnique({
    where: {
      clientId,
    },
    select: publicClientFields,
  });

  if (!client) {
    throw createServiceError("Client not found.", 404);
  }

  return client;
};

// ==========================================
// UPDATE CLIENT
// ==========================================

export const updateClient = async (clientId, updateData) => {
  const normalizedData = normalizeClientData(updateData);

  try {
    return await prisma.client.update({
      where: {
        clientId,
      },
      data: normalizedData,
      select: publicClientFields,
    });
  } catch (error) {
    if (error.code === "P2025") {
      throw createServiceError("Client not found.", 404);
    }

    if (error.code === "P2002") {
      throw createServiceError(
        "A client with this PAN, GSTIN, or user account already exists.",
        409
      );
    }

    if (error.code === "P2003") {
      throw createServiceError(
        "The linked user account does not exist.",
        400
      );
    }

    throw error;
  }
};
