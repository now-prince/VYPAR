import { format, isValid, parse } from 'date-fns';

const LOCAL_DATE_KEY_FORMAT = 'yyyy-MM-dd';

/**
 * Returns the current UTC ISO-8601 timestamp string.
 */
export function nowIsoString(): string {
  return new Date().toISOString();
}

/**
 * Derives an explicit local calendar date key (YYYY-MM-DD) from an ISO timestamp or Date.
 * Uses local timezone components rather than UTC slicing to avoid day shifts near midnight.
 */
export function toLocalDateKey(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (!isValid(date)) {
    throw new RangeError('Invalid date provided to toLocalDateKey.');
  }
  return format(date, LOCAL_DATE_KEY_FORMAT);
}

/**
 * Parses a YYYY-MM-DD local date key into a Date at local midnight.
 * Avoids `new Date('YYYY-MM-DD')` which JavaScript parses as UTC midnight.
 */
export function parseLocalDateKey(dateKey: string): Date {
  const parsed = parse(dateKey, LOCAL_DATE_KEY_FORMAT, new Date());
  if (!isValid(parsed) || format(parsed, LOCAL_DATE_KEY_FORMAT) !== dateKey) {
    throw new RangeError(`Invalid local date key: ${dateKey}`);
  }
  return parsed;
}

/**
 * Formats a timestamp or Date as a short user-facing local date (e.g., "30 Nov").
 */
export function formatShortDate(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (!isValid(date)) {
    throw new RangeError('Invalid date provided to formatShortDate.');
  }
  return format(date, 'd MMM');
}
