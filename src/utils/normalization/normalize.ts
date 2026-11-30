/**
 * Trims leading/trailing whitespace and collapses internal whitespace runs to a single space.
 */
export function cleanDisplayName(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/**
 * Normalizes an entity name for case-insensitive and whitespace-insensitive duplicate detection.
 */
export function normalizeName(input: string): string {
  return cleanDisplayName(input).toLowerCase();
}

/**
 * Normalizes a quantity + unit pair for deduplicating reusable quantity suggestions.
 */
export function normalizeQuantityKey(quantityValue: string, quantityUnit: string | null): string {
  const val = cleanDisplayName(quantityValue).toLowerCase();
  const unit = quantityUnit ? cleanDisplayName(quantityUnit).toLowerCase() : '';
  return `${val}::${unit}`;
}
