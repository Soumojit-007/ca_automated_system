
import { prisma } from "../../config/database.js";

// Fields returned by transaction queries.
const transactionSelect = {
  transactionId: true,
  clientId: true,
  createdBy: true,
  transactionType: true,
  status: true,
  referenceNumber: true,
  description: true,
  category: true,
  amount: true,
  taxAmount: true,
  currency: true,
  transactionDate: true,
  createdAt: true,
  updatedAt: true,
};

// Create a consistent service error.
const createServiceError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Convert Prisma Decimal values into strings.
// This preserves monetary precision in API responses.
const formatTransaction = (transaction) => ({
  ...transaction,
  amount: transaction.amount.toString(),
  taxAmount: transaction.taxAmount.toString(),
});

// 1. Create a new financial transaction.
export const createTransaction = async ({
  clientId,
  createdBy,
  transactionType,
  referenceNumber,
  description,
  category,
  amount,
  taxAmount = 0,
  currency = "INR",
  transactionDate,
}) => {
  try {
    const transaction = await prisma.transaction.create({
      data: {
        transactionType,
        referenceNumber: referenceNumber || null,
        description,
        category: category || null,

        // Convert monetary values to decimal strings.
        amount: String(amount),
        taxAmount: String(taxAmount),

        currency,
        transactionDate,

        // Status defaults to DRAFT in the database.
        client: {
          connect: { clientId },
        },

        creator: {
          connect: { userId: createdBy },
        },
      },

      select: transactionSelect,
    });

    return formatTransaction(transaction);
  } catch (error) {
    if (error.code === "P2003") {
      throw createServiceError(
        "The specified client or creator does not exist.",
        400
      );
    }

    if (error.code === "P2002") {
      throw createServiceError(
        "A transaction with this information already exists.",
        409
      );
    }

    throw error;
  }
};

// 2. Retrieve transactions with filters and pagination.
export const getTransactions = async ({
  clientId,
  transactionType,
  status,
  search,
  dateFrom,
  dateTo,
  page = 1,
  limit = 10,
}) => {
  const where = {
    ...(clientId !== undefined && { clientId }),

    ...(transactionType && { transactionType }),

    ...(status && { status }),

    ...(search && {
      OR: [
        {
          description: {
            contains: search,
          },
        },
        {
          referenceNumber: {
            contains: search,
          },
        },
        {
          category: {
            contains: search,
          },
        },
      ],
    }),

    ...(dateFrom || dateTo
      ? {
          transactionDate: {
            ...(dateFrom && {
              gte: dateFrom,
            }),

            ...(dateTo && {
              lt: new Date(
                Date.UTC(
                  dateTo.getUTCFullYear(),
                  dateTo.getUTCMonth(),
                  dateTo.getUTCDate() + 1
                )
              ),
            }),
          },
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [transactions, totalTransactions] =
    await prisma.$transaction([
      prisma.transaction.findMany({
        where,
        select: transactionSelect,
        orderBy: {
          transactionDate: "desc",
        },
        skip,
        take: limit,
      }),

      prisma.transaction.count({ where }),
    ]);

  return {
    transactions: transactions.map(formatTransaction),

    pagination: {
      currentPage: page,
      pageSize: limit,
      totalTransactions,
      totalPages: Math.ceil(totalTransactions / limit),
    },
  };
};

// 3. Retrieve one transaction by ID.
export const getTransactionById = async (transactionId) => {
  const transaction = await prisma.transaction.findUnique({
    where: { transactionId },
    select: transactionSelect,
  });

  if (!transaction) {
    throw createServiceError(
      "Transaction not found.",
      404
    );
  }

  return formatTransaction(transaction);
};

// 4. Update a transaction only while it is a DRAFT.
export const updateTransaction = async (
  transactionId,
  updateData
) => {
  try {
    const transaction = await prisma.$transaction(
      async (tx) => {
        // Check whether the transaction exists.
        const existingTransaction =
          await tx.transaction.findUnique({
            where: { transactionId },
            select: {
              transactionId: true,
              status: true,
            },
          });

        if (!existingTransaction) {
          throw createServiceError(
            "Transaction not found.",
            404
          );
        }

        // Posted and void transactions cannot be edited.
        if (existingTransaction.status !== "DRAFT") {
          throw createServiceError(
            "Only draft transactions can be updated.",
            409
          );
        }

        const data = {
          ...(updateData.transactionType !== undefined && {
            transactionType: updateData.transactionType,
          }),

          ...(updateData.referenceNumber !== undefined && {
            referenceNumber: updateData.referenceNumber,
          }),

          ...(updateData.description !== undefined && {
            description: updateData.description,
          }),

          ...(updateData.category !== undefined && {
            category: updateData.category,
          }),

          ...(updateData.amount !== undefined && {
            amount: String(updateData.amount),
          }),

          ...(updateData.taxAmount !== undefined && {
            taxAmount: String(updateData.taxAmount),
          }),

          ...(updateData.currency !== undefined && {
            currency: updateData.currency,
          }),

          ...(updateData.transactionDate !== undefined && {
            transactionDate: updateData.transactionDate,
          }),
        };

        // Conditional update prevents editing if the
        // transaction's status changes concurrently.
        const result = await tx.transaction.updateMany({
          where: {
            transactionId,
            status: "DRAFT",
          },
          data,
        });

        if (result.count === 0) {
          throw createServiceError(
            "Transaction could not be updated because its status has changed.",
            409
          );
        }

        return tx.transaction.findUnique({
          where: { transactionId },
          select: transactionSelect,
        });
      }
    );

    return formatTransaction(transaction);
  } catch (error) {
    if (error.code === "P2025") {
      throw createServiceError(
        "Transaction not found.",
        404
      );
    }

    if (error.code === "P2003") {
      throw createServiceError(
        "The operation references a record that does not exist.",
        400
      );
    }

    throw error;
  }
};
