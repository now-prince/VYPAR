import { describe, expect, it } from 'vitest';
import {
  BrokerageSettingsSchema,
  CreateTradeInputSchema,
  DEFAULT_BROKERAGE_RATE_PERCENT,
  PartySchema,
  PreferencesSchema,
  PricePinboardEntrySchema,
  ProductSchema,
  QuantitySuggestionSchema,
  TradeSchema,
} from '../../domain/models';
import { AppError } from '../../utils/validation/errors';
import { validateWithSchema } from '../../utils/validation/validate';

const NOW = '2026-11-30T11:30:00.000Z';

describe('Domain Schemas', () => {
  it('validates a valid Product and Party', () => {
    const product = validateWithSchema(ProductSchema, {
      id: 'prod-1',
      name: 'Basmati Rice',
      normalizedName: 'basmati rice',
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    });
    expect(product.name).toBe('Basmati Rice');

    const party = validateWithSchema(PartySchema, {
      id: 'party-1',
      name: 'Shree Traders',
      normalizedName: 'shree traders',
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    });
    expect(party.normalizedName).toBe('shree traders');
  });

  it('rejects empty Product or Party names with AppError', () => {
    expect(() =>
      validateWithSchema(ProductSchema, {
        id: 'prod-1',
        name: '   ',
        normalizedName: '',
        createdAt: NOW,
        updatedAt: NOW,
        archivedAt: null,
      }),
    ).toThrow(AppError);
  });

  it('validates a Trade (including same-party or partial) and rejects completely empty trade', () => {
    const validTrade = validateWithSchema(TradeSchema, {
      id: 'trade-1',
      productId: 'prod-1',
      sellerPartyId: 'party-1',
      buyerPartyId: 'party-1',
      quantityValue: '10',
      quantityUnit: 'bags',
      quantityDisplay: '10 bags',
      rate: 150000,
      totalBill: 1500000,
      calculationMode: 'auto',
      billNumber: 'B-101',
      note: null,
      localDateKey: '2026-11-30',
      createdAt: NOW,
      updatedAt: NOW,
      brokerageRateSnapshot: null,
      brokerageAmountSnapshot: null,
    });
    expect(validTrade.totalBill).toBe(1500000);

    expect(() =>
      validateWithSchema(CreateTradeInputSchema, {
        calculationMode: 'manual',
      }),
    ).toThrow(/Enter at least one trade detail/);
  });

  it('validates BrokerageSettings, PricePinboardEntry, QuantitySuggestion, and Preferences', () => {
    const brokerage = validateWithSchema(BrokerageSettingsSchema, {
      id: 'default',
      defaultRatePercent: DEFAULT_BROKERAGE_RATE_PERCENT,
      updatedAt: NOW,
    });
    expect(brokerage.defaultRatePercent).toBe(0.75);

    const pinboard = validateWithSchema(PricePinboardEntrySchema, {
      id: 'pin-1',
      productId: 'prod-1',
      price: 250000,
      updatedAt: NOW,
    });
    expect(pinboard.price).toBe(250000);

    const suggestion = validateWithSchema(QuantitySuggestionSchema, {
      id: 'qs-1',
      quantityValue: '50',
      quantityUnit: 'kg',
      normalizedKey: '50::kg',
      lastUsedAt: NOW,
      useCount: 1,
    });
    expect(suggestion.useCount).toBe(1);

    const prefs = validateWithSchema(PreferencesSchema, {});
    expect(prefs).toEqual({
      includeBrokerageInExport: false,
      lastExportFormat: 'pdf',
      theme: 'light',
    });
  });
});
