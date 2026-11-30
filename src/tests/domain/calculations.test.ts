import { describe, expect, it } from 'vitest';
import {
  calculateAutoTotalPaise,
  calculateBrokeragePaise,
  parseNumericQuantity,
} from '../../domain/calculations/tradeCalculation';
import { formatQuantityDisplay } from '../../domain/rules/tradeRules';
import { parseLocalDateKey, toLocalDateKey } from '../../utils/dates/dateUtils';
import { formatRupees, paiseToRupees, rupeesToPaise } from '../../utils/money/money';
import { normalizeName, normalizeQuantityKey } from '../../utils/normalization/normalize';

describe('Money, Calculations, Normalization, and Dates', () => {
  it('converts rupees to integer paise without floating-point drift', () => {
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise('100.50')).toBe(10050);
    expect(paiseToRupees(1999)).toBe(19.99);
    expect(formatRupees(125050)).toContain('1,250.50');
  });

  it('parses strictly numeric quantities and rejects ambiguous text for Auto total', () => {
    expect(parseNumericQuantity('12.5')).toBe(12.5);
    expect(parseNumericQuantity('2x50')).toBeNull();
    expect(parseNumericQuantity('loose')).toBeNull();
    expect(parseNumericQuantity('0')).toBeNull();

    expect(calculateAutoTotalPaise('10', 15000)).toBe(150000);
    expect(calculateAutoTotalPaise('2x50', 15000)).toBeNull();
  });

  it('calculates brokerage rounded to nearest paise', () => {
    // 0.75% of ₹1,000.00 (100000 paise) = 750 paise (₹7.50)
    expect(calculateBrokeragePaise(100000, 0.75)).toBe(750);
    // 0.75% of ₹333.33 (33333 paise) = 249.9975 -> 250 paise
    expect(calculateBrokeragePaise(33333, 0.75)).toBe(250);
  });

  it('normalizes entity names and quantity keys consistently', () => {
    expect(normalizeName('  Basmati   Rice ')).toBe('basmati rice');
    expect(normalizeQuantityKey(' 50 ', ' KG ')).toBe('50::kg');
    expect(formatQuantityDisplay(' 10 ', ' bags ')).toBe('10 bags');
    expect(formatQuantityDisplay(' 10 ', null)).toBe('10');
  });

  it('handles local date keys without UTC day shift', () => {
    const localDate = new Date(2026, 10, 30, 0, 15, 0); // 30 Nov 2026 00:15 local
    const key = toLocalDateKey(localDate);
    expect(key).toBe('2026-11-30');

    const parsed = parseLocalDateKey(key);
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(10);
    expect(parsed.getDate()).toBe(30);
  });
});
