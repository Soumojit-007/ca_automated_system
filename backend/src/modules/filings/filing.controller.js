
import {
  createFiling,
  getFilings,
  getFilingById,
  updateFiling,
} from "./filing.service.js";

// Create a new filing.
export const create = async (req, res, next) => {
  try {
    const filing = await createFiling({
      ...req.body,
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Filing record created successfully.",
      data: filing,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve all filings with filters and pagination.
export const getAll = async (req, res, next) => {
  try {
    const result = await getFilings(req.query);

    return res.status(200).json({
      success: true,
      message: "Filing records retrieved successfully.",
      data: result.filings,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve a specific filing.
export const getById = async (req, res, next) => {
  try {
    const filing = await getFilingById(
      req.params.filingId
    );

    return res.status(200).json({
      success: true,
      message: "Filing record retrieved successfully.",
      data: filing,
    });
  } catch (error) {
    next(error);
  }
};

// Update an existing draft filing.
export const update = async (req, res, next) => {
  try {
    const filing = await updateFiling(
      req.params.filingId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Filing record updated successfully.",
      data: filing,
    });
  } catch (error) {
    next(error);
  }
};
