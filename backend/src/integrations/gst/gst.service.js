
export const MAX_GST_RATE = 100;

const MAX_TAXABLE_AMOUNT = 999999999999999n;

// Current GST state and territory codes.
const VALID_GST_STATE_CODES = new Set([
  "01", "02", "03", "04", "05", "06",
  "07", "08", "09", "10", "11", "12",
  "13", "14", "15", "16", "17", "18",
  "19", "20", "21", "22", "23", "24",
  "26", "27", "29", "30", "31", "32",
  "33", "34", "35", "36", "37", "38",
  "97",
]);

const GSTIN_REGEX =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;

// Structural GSTIN validation only.
// Does not verify checksum or active GST portal registration.
export const validateGSTIN = (gstin) => {
  if (typeof gstin !== "string") {
    return {
      valid: false,
      message: "GSTIN must be a string.",
    };
  }

  const normalizedGSTIN = gstin.trim().toUpperCase();

  if (!GSTIN_REGEX.test(normalizedGSTIN)) {
    return {
      valid: false,
      message: "Invalid GSTIN format.",
    };
  }

  const stateCode = normalizedGSTIN.slice(0, 2);

  if (!VALID_GST_STATE_CODES.has(stateCode)) {
    return {
      valid: false,
      message: "Invalid or unsupported GST state code.",
    };
  }

  return {
    valid: true,
    gstin: normalizedGSTIN,
    stateCode,
  };
};
export const validateGSTStateCode  = (stateCode) => {
    if (typeof stateCode !== "string" || !VALID_GST_STATE_CODES.has(stateCode.trim())){
        return false;
    }
    const normalizedCode = stateCode.trim();
    return (
        /^\d{2}$/.test(normalizedCode) &&
    VALID_GST_STATE_CODES.has(normalizedCode)
    )
}
export const getGSTINStateCode = (gstin) => {
  const result = validateGSTIN(gstin);

  if (!result.valid) {
    throw new Error(result.message);
  }

  return result.stateCode;
};

// Convert a rupee amount into integer paise.
const toPaise = (amount) => {
  const value = String(amount);

  if (!/^\d{1,13}(\.\d{1,2})?$/.test(value)) {
    throw new Error(
      "Invalid monetary amount. Use a non-negative amount with at most two decimal places."
    );
  }

  const [rupees, fraction = ""] = value.split(".");

  const paise =
    BigInt(rupees) * 100n +
    BigInt(fraction.padEnd(2, "0"));

  if (paise > MAX_TAXABLE_AMOUNT) {
    throw new Error("Taxable amount exceeds the supported limit.");
  }

  return paise;
};

// Convert a percentage into basis points.
// Example: 18% = 1800 basis points.
const toBasisPoints = (rate) => {
  const value = String(rate);

  if (!/^\d{1,3}(\.\d{1,2})?$/.test(value)) {
    throw new Error("Invalid GST rate.");
  }

  const [whole, fraction = ""] = value.split(".");

  const basisPoints =
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, "0"));

  if (basisPoints > BigInt(MAX_GST_RATE * 100)) {
    throw new Error("GST rate cannot exceed 100%.");
  }

  return basisPoints;
};

// Convert integer paise into a rupee string.
const toRupees = (paise) => {
  const rupees = paise / 100n;
  const remainingPaise = paise % 100n;

  return `${rupees}.${String(remainingPaise).padStart(2, "0")}`;
};

const validateSupplyType = (supplyType) => {
  if (!["INTRA_STATE", "INTER_STATE"].includes(supplyType)) {
    throw new Error(
      "Supply type must be INTRA_STATE or INTER_STATE."
    );
  }
};

// Calculate GST for one taxable amount.
export const calculateGST = ({
  taxableAmount,
  gstRate,
  supplyType,
} = {}) => {
  validateSupplyType(supplyType);

  const taxablePaise = toPaise(taxableAmount);
  const rateBasisPoints = toBasisPoints(gstRate);

  // Calculate total GST and round to the nearest paise.
  const totalTaxPaise =
    (taxablePaise * rateBasisPoints + 5000n) / 10000n;

  let cgstPaise = 0n;
  let sgstPaise = 0n;
  let igstPaise = 0n;

  if (supplyType === "INTRA_STATE") {
    cgstPaise = totalTaxPaise / 2n;
    sgstPaise = totalTaxPaise - cgstPaise;
  } else {
    igstPaise = totalTaxPaise;
  }

  return {
    taxableAmount: toRupees(taxablePaise),
    gstRate: (Number(rateBasisPoints) / 100).toFixed(2),
    cgstAmount: toRupees(cgstPaise),
    sgstAmount: toRupees(sgstPaise),
    igstAmount: toRupees(igstPaise),
    totalTaxAmount: toRupees(
      cgstPaise + sgstPaise + igstPaise
    ),
    supplyType,
  };
};

// Calculate GST for multiple invoice items.
export const calculateGSTForItems = (items, supplyType) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one invoice item is required.");
  }

  validateSupplyType(supplyType);

  const results = items.map((item, index) => {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      throw new Error(`Invalid invoice item at index ${index}.`);
    }

    return calculateGST({
      taxableAmount: item.taxableAmount,
      gstRate: item.gstRate,
      supplyType,
    });
  });

  const totals = results.reduce(
  (acc, item) => {
    acc.taxablePaise += toPaise(item.taxableAmount);
    acc.cgstPaise += toPaise(item.cgstAmount);
    acc.sgstPaise += toPaise(item.sgstAmount);
    acc.igstPaise += toPaise(item.igstAmount);
    acc.totalTaxPaise += toPaise(item.totalTaxAmount);

    return acc;
  },
  {
    taxablePaise: 0n,
    cgstPaise: 0n,
    sgstPaise: 0n,
    igstPaise: 0n,
    totalTaxPaise: 0n,
  }
);

  return {
    items: results,
    summary: {
      taxableAmount: toRupees(totals.taxablePaise),
      cgstAmount: toRupees(totals.cgstPaise),
      sgstAmount: toRupees(totals.sgstPaise),
      igstAmount: toRupees(totals.igstPaise),
      totalTaxAmount: toRupees(totals.totalTaxPaise),
    },
  };
};
