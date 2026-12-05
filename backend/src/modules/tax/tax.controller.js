
import {
  createTaxRecord,
  getTaxRecords,
  getTaxRecordById,
  updateTaxRecord,
} from "./tax.service.js";

// 1. Create a new tax record.
export const create = async (req, res, next) => {
  try {
    const taxRecord = await createTaxRecord({
      ...req.body,

      // Get the creator ID from authenticated user.
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Tax record created successfully.",
      data: taxRecord,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Retrieve tax records with filters and pagination.
export const getAll = async (req, res, next) => {
  try {
    const result = await getTaxRecords(req.query);

    return res.status(200).json({
      success: true,
      message: "Tax records retrieved successfully.",
      data: result.records,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Retrieve a tax record by ID.
export const getById = async (req, res, next) => {
  try {
    const taxRecord = await getTaxRecordById(
      req.params.taxRecordId
    );

    return res.status(200).json({
      success: true,
      message: "Tax record retrieved successfully.",
      data: taxRecord,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update an existing draft tax record.
export const update = async (req, res, next) => {
  try {
    const taxRecord = await updateTaxRecord(
      req.params.taxRecordId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Tax record updated successfully.",
      data: taxRecord,
    });
  } catch (error) {
    next(error);
  }
};
