const STRICT_NUMERIC_PATTERN = /^\d+(?:\.\d+)?$/;

/**
 * Parses a quantity string strictly when it represents an unambiguous positive number.
 * Returns null for text or composite quantities (e.g., "2x50", "loose") so Auto total
 * never computes an incorrect value silently.
 */
export function parseNumericQuantity(quantityValue: string): number | null {
  const trimmed = quantityValue.trim();
  if (!STRICT_NUMERIC_PATTERN.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

/**
 * Calculates total bill in integer paise from a quantity string and rate in paise.
 * Returns null if quantity cannot be parsed unambiguously or rate is invalid.
 */
export function calculateAutoTotalPaise(quantityValue: string, ratePaise: number): number | null {
  if (!Number.isSafeInteger(ratePaise) || ratePaise < 0) {
    return null;
  }
  const numericQty = parseNumericQuantity(quantityValue);
  if (numericQty === null) {
    return null;
  }
  const result = Math.round(numericQty * ratePaise);
  if (!Number.isSafeInteger(result)) {
    return null;
  }
  return result;
}

/**
 * Calculates brokerage amount in integer paise from total bill (paise) and percentage rate.
 */
export function calculateBrokeragePaise(totalBillPaise: number, ratePercent: number): number {
  if (!Number.isSafeInteger(totalBillPaise) || totalBillPaise < 0) {
    throw new RangeError('Total bill must be a non-negative safe integer in paise.');
  }
  if (!Number.isFinite(ratePercent) || ratePercent < 0 || ratePercent > 100) {
    throw new RangeError('Brokerage percentage must be between 0 and 100.');
  }
  return Math.round((totalBillPaise * ratePercent) / 100);
}
