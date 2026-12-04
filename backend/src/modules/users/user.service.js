
import bcrypt from "bcryptjs";

import { prisma } from "../../config/database.js";
import environment from "../../config/environment.js";

// ==========================================
// PUBLIC USER FIELDS
// ==========================================

const publicUserFields = {
  userId: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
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
// CREATE USER
// ==========================================

export const createUser = async ({ password, ...userData }) => {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: userData.email,
    },
  });

  if (existingUser) {
    throw createServiceError(
      "A user with this email already exists.",
      409
    );
  }

  const passwordHash = await bcrypt.hash(
    password,
    environment.BCRYPT_SALT_ROUNDS
  );

  try {
    return await prisma.user.create({
      data: {
        ...userData,
        passwordHash,
      },
      select: publicUserFields,
    });
  } catch (error) {
    // Handle duplicate email if another request
    // creates the same email concurrently.
    if (error.code === "P2002") {
      throw createServiceError(
        "A user with this email already exists.",
        409
      );
    }

    throw error;
  }
};

// ==========================================
// GET ALL USERS
// ==========================================

export const getUsers = async ({
  role,
  isActive,
  page = 1,
  limit = 10,
}) => {
  const where = {
    ...(role && { role }),
    ...(isActive !== undefined && { isActive }),
  };

  const skip = (page - 1) * limit;

  const [users, totalUsers] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: publicUserFields,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      currentPage: page,
      pageSize: limit,
      totalUsers,
      totalPages: Math.ceil(totalUsers / limit),
    },
  };
};

// ==========================================
// GET USER BY ID
// ==========================================

export const getUserById = async (userId) => {
  const user = await prisma.user.findUnique({
    where: {
      userId,
    },
    select: publicUserFields,
  });

  if (!user) {
    throw createServiceError("User not found.", 404);
  }

  return user;
};

// ==========================================
// UPDATE USER
// ==========================================

export const updateUser = async (userId, updateData) => {
  try {
    return await prisma.user.update({
      where: {
        userId,
      },
      data: updateData,
      select: publicUserFields,
    });
  } catch (error) {
    if (error.code === "P2025") {
      throw createServiceError("User not found.", 404);
    }

    if (error.code === "P2002") {
      throw createServiceError(
        "A user with this email already exists.",
        409
      );
    }

    throw error;
  }
};
