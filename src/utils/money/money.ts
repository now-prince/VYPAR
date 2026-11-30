/**
 * Money representation: integer paise (1 INR = 100 paise) to eliminate floating-point errors.
 */

export const PAISE_PER_RUPEE = 100;

/**
 * Converts a rupee amount (number or numeric string) into integer paise.
 * Throws if the input is not a finite non-negative number.
 */
export function rupeesToPaise(rupees: number | string): number {
  const numeric = typeof rupees === 'string' ? Number(rupees.trim()) : rupees;
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new RangeError('Rupee amount must be a finite non-negative number.');
  }
  return Math.round(numeric * PAISE_PER_RUPEE);
}

/**
 * Converts integer paise to a decimal rupee number.
 */
export function paiseToRupees(paise: number): number {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError('Paise amount must be a safe integer.');
  }
  return paise / PAISE_PER_RUPEE;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats integer paise as an Indian Rupee string (e.g., ₹1,250.00).
 */
export function formatRupees(paise: number): string {
  return inrFormatter.format(paiseToRupees(paise));
}
