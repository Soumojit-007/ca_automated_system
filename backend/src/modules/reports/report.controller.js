
import {
  createReport,
  getReports,
  getReportById,
  updateReport,
} from "./report.service.js";

// 1. Create a financial report request.
export const create = async (req, res, next) => {
  try {
    const report = await createReport({
      ...req.body,

      // Get the requesting user's ID from authentication.
      generatedBy: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Financial report request created successfully.",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Retrieve reports with filters and pagination.
export const getAll = async (req, res, next) => {
  try {
    const result = await getReports(req.query);

    return res.status(200).json({
      success: true,
      message: "Financial reports retrieved successfully.",
      data: result.reports,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Retrieve a report by ID.
export const getById = async (req, res, next) => {
  try {
    const report = await getReportById(req.params.reportId);

    return res.status(200).json({
      success: true,
      message: "Financial report retrieved successfully.",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update report metadata.
export const update = async (req, res, next) => {
  try {
    const report = await updateReport(
      req.params.reportId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Financial report updated successfully.",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};
