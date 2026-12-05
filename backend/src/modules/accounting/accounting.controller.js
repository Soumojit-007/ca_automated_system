
import {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
} from "./accounting.service.js";

// 1. Create a new transaction.
export const create = async (req, res, next) => {
  try {
    const transaction = await createTransaction({
      ...req.body,

      // Always use the authenticated user's ID.
      // Never accept createdBy from the frontend.
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Transaction created successfully.",
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Retrieve transactions with filters and pagination.
export const getAll = async (req, res, next) => {
  try {
    const result = await getTransactions(req.query);

    return res.status(200).json({
      success: true,
      message: "Transactions retrieved successfully.",
      data: result.transactions,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Retrieve a transaction by ID.
export const getById = async (req, res, next) => {
  try {
    const transaction = await getTransactionById(
      req.params.transactionId
    );

    return res.status(200).json({
      success: true,
      message: "Transaction retrieved successfully.",
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update an existing draft transaction.
export const update = async (req, res, next) => {
  try {
    const transaction = await updateTransaction(
      req.params.transactionId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Transaction updated successfully.",
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};
