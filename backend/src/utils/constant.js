
export const USER_ROLES = Object.freeze({
  ADMIN: "ADMIN",
  CA: "CA",
  ACCOUNTANT: "ACCOUNTANT",
  CLIENT: "CLIENT",
});

export const ASSIGNMENT_ROLES = Object.freeze({
  CA: "CA",
  ACCOUNTANT: "ACCOUNTANT",
});

export const DOCUMENT_STATUSES = Object.freeze({
  UPLOADED: "UPLOADED",
  UNDER_REVIEW: "UNDER_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  ARCHIVED: "ARCHIVED",
});

export const TRANSACTION_TYPES = Object.freeze({
  INCOME: "INCOME",
  EXPENSE: "EXPENSE",
  TRANSFER: "TRANSFER",
  ADJUSTMENT: "ADJUSTMENT",
});

export const TRANSACTION_STATUSES = Object.freeze({
  DRAFT: "DRAFT",
  POSTED: "POSTED",
  VOID: "VOID",
});

export const BANK_TRANSACTION_TYPES = Object.freeze({
  DEBIT: "DEBIT",
  CREDIT: "CREDIT",
});

export const RECONCILIATION_STATUSES = Object.freeze({
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
  REVIEW_REQUIRED: "REVIEW_REQUIRED",
});

export const RECONCILIATION_MATCH_STATUSES = Object.freeze({
  MATCHED: "MATCHED",
  PARTIALLY_MATCHED: "PARTIALLY_MATCHED",
  UNMATCHED: "UNMATCHED",
  DISPUTED: "DISPUTED",
});

export const TAX_TYPES = Object.freeze({
  GST: "GST",
  INCOME_TAX: "INCOME_TAX",
  TDS: "TDS",
  OTHER: "OTHER",
});

export const TAX_RECORD_STATUSES = Object.freeze({
  DRAFT: "DRAFT",
  CALCULATED: "CALCULATED",
  FILED: "FILED",
  AMENDED: "AMENDED",
});

export const FINANCIAL_REPORT_TYPES = Object.freeze({
  PROFIT_AND_LOSS: "PROFIT_AND_LOSS",
  BALANCE_SHEET: "BALANCE_SHEET",
  CASH_FLOW: "CASH_FLOW",
  TRIAL_BALANCE: "TRIAL_BALANCE",
  GENERAL_LEDGER: "GENERAL_LEDGER",
});

export const FINANCIAL_REPORT_STATUSES = Object.freeze({
  GENERATING: "GENERATING",
  GENERATED: "GENERATED",
  FAILED: "FAILED",
});

export const REPORT_FORMATS = Object.freeze({
  PDF: "PDF",
  XLSX: "XLSX",
  CSV: "CSV",
});

export const FILING_TYPES = Object.freeze({
  GSTR1: "GSTR1",
  GSTR3B: "GSTR3B",
  INCOME_TAX_RETURN: "INCOME_TAX_RETURN",
  TDS_RETURN: "TDS_RETURN",
  OTHER: "OTHER",
});

export const FILING_STATUSES = Object.freeze({
  DRAFT: "DRAFT",
  PENDING_APPROVAL: "PENDING_APPROVAL",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  SUBMITTED: "SUBMITTED",
  ACKNOWLEDGED: "ACKNOWLEDGED",
  FAILED: "FAILED",
});

export const APPROVAL_STATUSES = Object.freeze({
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
});

export const PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
});

export const FILE_UPLOAD = Object.freeze({
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10 MB
  MAX_FILES: 1,
  ALLOWED_MIME_TYPES: Object.freeze([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "text/csv",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ]),
});

export const SUPPORTED_CURRENCIES = Object.freeze({
  INR: "INR",
});

export const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
});
