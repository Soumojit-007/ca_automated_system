
import {
  createReconciliation,
  getReconciliations,
  getReconciliationById,
  updateReconciliation,
} from "./reconciliation.service.js";

// 1. Create a new reconciliation.
export const create = async (req, res, next) => {
  try {
    const reconciliation = await createReconciliation({
      ...req.body,

      // Use the authenticated user's ID.
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Reconciliation created successfully.",
      data: reconciliation,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Retrieve reconciliations with filters and pagination.
export const getAll = async (req, res, next) => {
  try {
    const result = await getReconciliations(req.query);

    return res.status(200).json({
      success: true,
      message: "Reconciliations retrieved successfully.",
      data: result.reconciliations,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Retrieve a reconciliation by ID.
export const getById = async (req, res, next) => {
  try {
    const reconciliation = await getReconciliationById(
      req.params.reconciliationId
    );

    return res.status(200).json({
      success: true,
      message: "Reconciliation retrieved successfully.",
      data: reconciliation,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update an existing reconciliation.
export const update = async (req, res, next) => {
  try {
    const reconciliation = await updateReconciliation(
      req.params.reconciliationId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Reconciliation updated successfully.",
      data: reconciliation,
    });
  } catch (error) {
    next(error);
  }
};
