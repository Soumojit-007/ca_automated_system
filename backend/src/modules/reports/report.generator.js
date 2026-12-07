
import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";

import { prisma } from "../../config/database.js";
import logger from "../../utils/logger.js";

const SUPPORTED_FORMATS = ["PDF", "XLSX", "CSV"];

const SUPPORTED_REPORT_TYPES = [
  "PROFIT_AND_LOSS",
  "BALANCE_SHEET",
  "CASH_FLOW",
  "TRIAL_BALANCE",
  "GENERAL_LEDGER",
];

const toNumber = (value) => Number(value?.toString() ?? 0);

const formatAmount = (value, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN");

const validateInput = ({
  clientId,
  reportType,
  periodStart,
  periodEnd,
  fileFormat,
}) => {
  if (!Number.isInteger(Number(clientId)) || Number(clientId) <= 0) {
    throw new Error("A valid client ID is required.");
  }

  if (!SUPPORTED_REPORT_TYPES.includes(reportType)) {
    throw new Error("Unsupported report type.");
  }

  if (!SUPPORTED_FORMATS.includes(fileFormat)) {
    throw new Error("Unsupported report format.");
  }

  const start = new Date(periodStart);
  const end = new Date(periodEnd);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    throw new Error("Invalid report date range.");
  }

  return { start, end };
};

const fetchReportData = async ({
  clientId,
  start,
  end,
}) => {
  const client = await prisma.client.findUnique({
    where: {
      clientId: Number(clientId),
    },
    select: {
      clientId: true,
      clientName: true,
      pan: true,
      gstin: true,
    },
  });

  if (!client) {
    throw new Error("Client not found.");
  }

  const endOfDay = new Date(end);
  endOfDay.setHours(23, 59, 59, 999);

  const transactions = await prisma.transaction.findMany({
    where: {
      clientId: Number(clientId),
      status: "POSTED",
      transactionDate: {
        gte: start,
        lte: endOfDay,
      },
    },
    select: {
      transactionId: true,
      transactionType: true,
      referenceNumber: true,
      description: true,
      category: true,
      amount: true,
      taxAmount: true,
      currency: true,
      transactionDate: true,
      status: true,
    },
    orderBy: {
      transactionDate: "asc",
    },
  });

  return { client, transactions };
};

const buildProfitAndLoss = (transactions) => {
  const income = transactions.filter(
    (item) => item.transactionType === "INCOME"
  );

  const expenses = transactions.filter(
    (item) => item.transactionType === "EXPENSE"
  );

  const totalIncome = income.reduce(
    (sum, item) => sum + toNumber(item.amount),
    0
  );

  const totalExpenses = expenses.reduce(
    (sum, item) => sum + toNumber(item.amount),
    0
  );

  const totalIncomeTax = income.reduce(
    (sum, item) => sum + toNumber(item.taxAmount),
    0
  );

  const totalExpenseTax = expenses.reduce(
    (sum, item) => sum + toNumber(item.taxAmount),
    0
  );

  return {
    reportType: "PROFIT_AND_LOSS",
    totalIncome,
    totalExpenses,
    netProfit: totalIncome - totalExpenses,
    totalIncomeTax,
    totalExpenseTax,
    incomeTransactions: income.length,
    expenseTransactions: expenses.length,
    income,
    expenses,
  };
};

const buildCashFlow = (transactions) => {
  const income = transactions.filter(
    (item) => item.transactionType === "INCOME"
  );

  const expenses = transactions.filter(
    (item) => item.transactionType === "EXPENSE"
  );

  const totalInflows = income.reduce(
    (sum, item) => sum + toNumber(item.amount),
    0
  );

  const totalOutflows = expenses.reduce(
    (sum, item) => sum + toNumber(item.amount),
    0
  );

  return {
    reportType: "CASH_FLOW",
    totalInflows,
    totalOutflows,
    netCashMovement: totalInflows - totalOutflows,
    inflowTransactions: income.length,
    outflowTransactions: expenses.length,
    income,
    expenses,
    note:
      "This is a transaction-derived cash movement summary. " +
      "Transfer and adjustment transactions are excluded because " +
      "the current transaction model does not identify their cash-flow treatment.",
  };
};

const buildGeneralLedger = (transactions) => {
  const totalDebits = transactions
    .filter((item) => item.transactionType === "EXPENSE")
    .reduce((sum, item) => sum + toNumber(item.amount), 0);

  const totalCredits = transactions
    .filter((item) => item.transactionType === "INCOME")
    .reduce((sum, item) => sum + toNumber(item.amount), 0);

  return {
    reportType: "GENERAL_LEDGER",
    totalTransactions: transactions.length,
    totalDebits,
    totalCredits,
    transactions: transactions.map((item) => ({
      transactionId: item.transactionId,
      date: item.transactionDate,
      referenceNumber: item.referenceNumber,
      description: item.description,
      category: item.category,
      transactionType: item.transactionType,
      amount: toNumber(item.amount),
      taxAmount: toNumber(item.taxAmount),
      currency: item.currency,
    })),
    note:
      "This is a transaction register, not a double-entry general ledger. " +
      "The current schema does not contain ledger accounts or debit-credit postings.",
  };
};

const buildReport = (reportType, transactions) => {
  switch (reportType) {
    case "PROFIT_AND_LOSS":
      return buildProfitAndLoss(transactions);

    case "CASH_FLOW":
      return buildCashFlow(transactions);

    case "GENERAL_LEDGER":
      return buildGeneralLedger(transactions);

    case "BALANCE_SHEET":
      throw new Error(
        "Balance Sheet generation requires asset, liability, and equity balances. " +
        "These are not represented in the current transaction schema."
      );

    case "TRIAL_BALANCE":
      throw new Error(
        "Trial Balance generation requires ledger accounts and debit-credit postings. " +
        "These are not represented in the current transaction schema."
      );

    default:
      throw new Error("Unsupported report type.");
  }
};

const getReportRows = (reportData) => {
  if (reportData.transactions) {
    return reportData.transactions.map((item) => ({
      Date: formatDate(item.date),
      Reference: item.referenceNumber ?? "",
      Description: item.description,
      Category: item.category ?? "",
      Type: item.transactionType,
      Amount: item.amount,
      Tax: item.taxAmount,
      Currency: item.currency,
    }));
  }

  if (reportData.income && reportData.expenses) {
    return [
      ...reportData.income.map((item) => ({
        Date: formatDate(item.transactionDate),
        Description: item.description,
        Category: item.category ?? "",
        Type: "INCOME",
        Amount: toNumber(item.amount),
        Tax: toNumber(item.taxAmount),
        Currency: item.currency,
      })),
      ...reportData.expenses.map((item) => ({
        Date: formatDate(item.transactionDate),
        Description: item.description,
        Category: item.category ?? "",
        Type: "EXPENSE",
        Amount: toNumber(item.amount),
        Tax: toNumber(item.taxAmount),
        Currency: item.currency,
      })),
    ];
  }

  return [];
};

const buildCsv = (reportData) => {
  const rows = getReportRows(reportData);

  if (!rows.length) {
    return Buffer.from("No transactions found for this period.\n");
  }

  const headers = Object.keys(rows[0]);

  const escapeCsv = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCsv(row[header])).join(",")
    ),
  ].join("\n");

  return Buffer.from(csv, "utf-8");
};

const buildXlsx = async (reportData, metadata) => {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "CA Accounting Management System";
  workbook.created = new Date();

  const summary = workbook.addWorksheet("Report Summary");

  summary.addRows([
    ["Report Type", metadata.reportType],
    ["Client", metadata.clientName],
    ["Period Start", formatDate(metadata.periodStart)],
    ["Period End", formatDate(metadata.periodEnd)],
  ]);

  for (const [key, value] of Object.entries(reportData)) {
    if (
      ["income", "expenses", "transactions", "note"].includes(key) ||
      Array.isArray(value)
    ) {
      continue;
    }

    if (typeof value === "number" || typeof value === "string") {
      summary.addRow([key, value]);
    }
  }

  const rows = getReportRows(reportData);

  if (rows.length) {
    const worksheet = workbook.addWorksheet("Transactions");
    worksheet.columns = Object.keys(rows[0]).map((key) => ({
      header: key,
      key,
      width: Math.max(key.length + 5, 18),
    }));

    worksheet.addRows(rows);
    worksheet.getRow(1).font = { bold: true };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
};

const buildPdf = (reportData, metadata) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 45,
        size: "A4",
        bufferPages: true,
      });

      const chunks = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("error", reject);
      doc.on("end", () => resolve(Buffer.concat(chunks)));

      doc.fontSize(18).text("Financial Report", {
        align: "center",
      });

      doc.moveDown();

      doc.fontSize(10);
      doc.text(`Report Type: ${metadata.reportType}`);
      doc.text(`Client: ${metadata.clientName}`);
      doc.text(`Period: ${formatDate(metadata.periodStart)} - ${formatDate(metadata.periodEnd)}`);

      doc.moveDown();
      doc.fontSize(13).text("Summary");
      doc.moveDown(0.5);
      doc.fontSize(10);

      for (const [key, value] of Object.entries(reportData)) {
        if (
          ["income", "expenses", "transactions", "note"].includes(key) ||
          Array.isArray(value)
        ) {
          continue;
        }

        if (typeof value === "number" || typeof value === "string") {
          doc.text(`${key}: ${value}`);
        }
      }

      const rows = getReportRows(reportData);

      if (rows.length) {
        doc.moveDown();
        doc.fontSize(13).text("Transaction Details");
        doc.moveDown(0.5);
        doc.fontSize(8);

        rows.forEach((row, index) => {
          const line = Object.entries(row)
            .map(([key, value]) => `${key}: ${value}`)
            .join(" | ");

          doc.text(line, {
            width: 500,
          });

          if (index < rows.length - 1) {
            doc.moveDown(0.3);
          }
        });
      }

      if (reportData.note) {
        doc.moveDown();
        doc.fontSize(8).text(`Note: ${reportData.note}`);
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });

const generateFile = async (reportData, metadata) => {
  switch (metadata.fileFormat) {
    case "CSV":
      return buildCsv(reportData);

    case "XLSX":
      return buildXlsx(reportData, metadata);

    case "PDF":
      return buildPdf(reportData, metadata);

    default:
      throw new Error("Unsupported report file format.");
  }
};

/**
 * Generates a financial report file.
 *
 * This function is compatible with createReportProcessor's
 * generateReport dependency.
 */
export const generateReport = async ({
  reportId,
  clientId,
  reportType,
  periodStart,
  periodEnd,
  fileFormat,
}) => {
  try {
    const { start, end } = validateInput({
      clientId,
      reportType,
      periodStart,
      periodEnd,
      fileFormat,
    });

    const { client, transactions } = await fetchReportData({
      clientId,
      start,
      end,
    });

    const reportData = buildReport(reportType, transactions);

    const metadata = {
      reportId,
      clientId: Number(clientId),
      clientName: client.clientName,
      reportType,
      periodStart: start,
      periodEnd: end,
      fileFormat,
      generatedAt: new Date(),
    };

    const buffer = await generateFile(reportData, metadata);

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new Error("Report generation returned an empty file.");
    }

    logger.info("Report file generated successfully", {
      reportId,
      clientId,
      reportType,
      fileFormat,
      transactionCount: transactions.length,
    });

    return {
      buffer,
      fileName: `${reportType}_${clientId}_${reportId}.${fileFormat.toLowerCase()}`,
      mimeType: {
        PDF: "application/pdf",
        XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        CSV: "text/csv",
      }[fileFormat],
      reportData,
    };
  } catch (error) {
    logger.error("Report generation failed", {
      reportId,
      clientId,
      reportType,
      error: error.message,
    });

    throw error;
  }
};
