
const BANK_TRANSACTION_TYPES = Object.freeze({
  DEBIT: "DEBIT",
  CREDIT: "CREDIT",
});

// Validate and normalize monetary values without converting
// them to floating-point numbers.
const normalizeAmount = (value, fieldName = "amount") => {
  const amount = String(value ?? "").trim();

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new Error(`${fieldName} must be a valid positive amount.`);
  }

  if (Number(amount) <= 0) {
    throw new Error(`${fieldName} must be greater than zero.`);
  }

  return amount;
};

// Normalize transaction dates.
const normalizeTransactionDate = (value) => {
  const date = value instanceof Date
    ? value
    : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid bank transaction date.");
  }

  return date;
};

// Normalize an individual bank statement row.
export const normalizeBankTransaction = (row) => {
  if (!row || typeof row !== "object") {
    throw new Error("Invalid bank transaction record.");
  }

  const description = String(row.description ?? "").trim();

  if (!description) {
    throw new Error("Transaction description is required.");
  }

  const transactionType = String(
    row.transactionType ?? ""
  ).toUpperCase();

  if (!Object.values(BANK_TRANSACTION_TYPES).includes(transactionType)) {
    throw new Error("Transaction type must be DEBIT or CREDIT.");
  }

  const bankReference = row.bankReference
    ? String(row.bankReference).trim()
    : null;

  const balanceAfterTransaction =
    row.balanceAfterTransaction === undefined ||
    row.balanceAfterTransaction === null ||
    row.balanceAfterTransaction === ""
      ? null
      : normalizeAmount(
          row.balanceAfterTransaction,
          "Balance after transaction"
        );

  return {
    bankReference,
    description,
    transactionType,
    amount: normalizeAmount(row.amount),
    balanceAfterTransaction,
    transactionDate: normalizeTransactionDate(
      row.transactionDate
    ),
  };
};

// Validate and normalize multiple statement rows.
// Invalid rows are reported with their corresponding row numbers.
export const normalizeBankStatementRows = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Bank statement must contain transaction rows.");
  }

  const normalizedRows = [];
  const errors = [];

  rows.forEach((row, index) => {
    try {
      normalizedRows.push(normalizeBankTransaction(row));
    } catch (error) {
      errors.push({
        row: index + 1,
        message: error.message,
      });
    }
  });

  if (errors.length > 0) {
    const validationError = new Error(
      "Bank statement contains invalid transaction records."
    );

    validationError.statusCode = 400;
    validationError.details = errors;

    throw validationError;
  }

  return normalizedRows;
};

// Provider integration is intentionally not implemented yet.
// A real provider adapter will be connected once selected.
export const fetchBankTransactions = async () => {
  const error = new Error(
    "Banking API provider has not been configured."
  );

  error.statusCode = 501;
  throw error;
};

export const syncBankTransactions = async () => {
  const error = new Error(
    "Bank transaction synchronization is not configured yet."
  );

  error.statusCode = 501;
  throw error;
};
