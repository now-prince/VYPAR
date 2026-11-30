import { cleanDisplayName } from '../../utils/normalization/normalize';

/**
 * Formats an optional quantity value and optional unit into a consistent display string.
 */
export function formatQuantityDisplay(
  quantityValue: string | null,
  quantityUnit: string | null,
): string | null {
  const cleanValue = quantityValue ? cleanDisplayName(quantityValue) : '';
  const cleanUnit = quantityUnit ? cleanDisplayName(quantityUnit) : '';
  if (cleanValue && cleanUnit) return `${cleanValue} ${cleanUnit}`;
  if (cleanValue) return cleanValue;
  if (cleanUnit) return cleanUnit;
  return null;
}
