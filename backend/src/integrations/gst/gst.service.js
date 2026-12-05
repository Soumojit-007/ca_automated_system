
const SUPPLY_TYPES = Object.freeze({
  INTRA_STATE: "INTRA_STATE",
  INTER_STATE: "INTER_STATE",
});

// Convert rupees into integer paise without floating-point arithmetic.
const toPaise = (value, fieldName = "Amount") => {
  const amount = String(value ?? "").trim();

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new Error(`${fieldName} must be a valid monetary amount.`);
  }

  const [rupees, fraction = ""] = amount.split(".");
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(paise)) {
    throw new Error(`${fieldName} exceeds the supported amount.`);
  }

  return paise;
};

// Convert a decimal GST rate into basis points.
// Example: 18% becomes 1800.
const toBasisPoints = (rate) => {
  const value = String(rate ?? "").trim();

  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error("GST rate must be a valid percentage.");
  }

  const [whole, fraction = ""] = value.split(".");
  const basisPoints =
    Number(whole) * 100 + Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(basisPoints) || basisPoints > 10000) {
    throw new Error("GST rate must be between 0 and 100.");
  }

  return basisPoints;
};

// Round a positive integer division to the nearest integer.
// Half values are rounded upwards.
const divideAndRound = (numerator, denominator) => {
  return Math.floor(
    (numerator + Math.floor(denominator / 2)) / denominator
  );
};

// Convert integer paise back into a two-decimal rupee string.
const toRupees = (paise) => {
  const rupees = Math.floor(paise / 100);
  const remainingPaise = paise % 100;

  return `${rupees}.${String(remainingPaise).padStart(2, "0")}`;
};

// Calculate GST for one taxable amount.
export const calculateGST = ({
  taxableAmount,
  gstRate,
  supplyType,
}) => {
  if (!Object.values(SUPPLY_TYPES).includes(supplyType)) {
    throw new Error(
      "Supply type must be INTRA_STATE or INTER_STATE."
    );
  }

  const taxablePaise = toPaise(
    taxableAmount,
    "Taxable amount"
  );

  const rateBasisPoints = toBasisPoints(gstRate);

  if (taxablePaise <= 0) {
    throw new Error("Taxable amount must be greater than zero.");
  }

  // Calculate the total GST amount.
  const totalTaxPaise = divideAndRound(
    taxablePaise * rateBasisPoints,
    10000
  );

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (supplyType === SUPPLY_TYPES.INTRA_STATE) {
    // Split the total GST into CGST and SGST.
    // Any odd paise is assigned to SGST to preserve the total.
    cgstPaise = Math.floor(totalTaxPaise / 2);
    sgstPaise = totalTaxPaise - cgstPaise;
  } else {
    igstPaise = totalTaxPaise;
  }

  const totalAmountPaise = taxablePaise + totalTaxPaise;

  return {
    taxableAmount: toRupees(taxablePaise),
    gstRate: String(gstRate),
    cgstAmount: toRupees(cgstPaise),
    sgstAmount: toRupees(sgstPaise),
    igstAmount: toRupees(igstPaise),
    totalTaxAmount: toRupees(totalTaxPaise),
    totalAmount: toRupees(totalAmountPaise),
    supplyType,
  };
};

// Calculate GST for multiple invoice items.
export const calculateGSTForItems = (items, supplyType) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one invoice item is required.");
  }

  const calculatedItems = items.map((item, index) => {
    try {
      return {
        ...item,
        ...calculateGST({
          taxableAmount: item.taxableAmount,
          gstRate: item.gstRate,
          supplyType,
        }),
      };
    } catch (error) {
      throw new Error(
        `Invalid invoice item at position ${index + 1}: ${error.message}`
      );
    }
  });

  const totals = calculatedItems.reduce(
    (result, item) => ({
      taxableAmount:
        result.taxableAmount + toPaise(item.taxableAmount),
      cgstAmount:
        result.cgstAmount + toPaise(item.cgstAmount),
      sgstAmount:
        result.sgstAmount + toPaise(item.sgstAmount),
      igstAmount:
        result.igstAmount + toPaise(item.igstAmount),
      totalTaxAmount:
        result.totalTaxAmount + toPaise(item.totalTaxAmount),
      totalAmount:
        result.totalAmount + toPaise(item.totalAmount),
    }),
    {
      taxableAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      totalTaxAmount: 0,
      totalAmount: 0,
    }
  );

  return {
    supplyType,
    items: calculatedItems,
    totals: {
      taxableAmount: toRupees(totals.taxableAmount),
      cgstAmount: toRupees(totals.cgstAmount),
      sgstAmount: toRupees(totals.sgstAmount),
      igstAmount: toRupees(totals.igstAmount),
      totalTaxAmount: toRupees(totals.totalTaxAmount),
      totalAmount: toRupees(totals.totalAmount),
    },
  };
};
