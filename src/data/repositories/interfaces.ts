import type {
  BrokerageSettings,
  CreatePartyInput,
  CreateProductInput,
  CreateTradeInput,
  Party,
  PricePinboardEntry,
  Product,
  QuantitySuggestion,
  Trade,
} from '../../domain/models';

export interface ProductRepository {
  getById(id: string): Promise<Product | null>;
  getByNormalizedName(normalizedName: string): Promise<Product | null>;
  listAll(options?: { includeArchived?: boolean }): Promise<Product[]>;
  create(input: CreateProductInput): Promise<Product>;
  updateName(id: string, name: string): Promise<Product>;
  archive(id: string): Promise<Product>;
}

export interface PartyRepository {
  getById(id: string): Promise<Party | null>;
  getByNormalizedName(normalizedName: string): Promise<Party | null>;
  listAll(options?: { includeArchived?: boolean }): Promise<Party[]>;
  create(input: CreatePartyInput): Promise<Party>;
  updateName(id: string, name: string): Promise<Party>;
  archive(id: string): Promise<Party>;
}

export interface TradeQueryFilter {
  localDateKey?: string;
  productId?: string;
  partyId?: string;
  fromDateKey?: string;
  toDateKey?: string;
}

export interface TradeRepository {
  getById(id: string): Promise<Trade | null>;
  list(filter?: TradeQueryFilter): Promise<Trade[]>;
  create(input: CreateTradeInput): Promise<Trade>;
  update(id: string, input: CreateTradeInput): Promise<Trade>;
  delete(id: string): Promise<void>;
  countByProductId(productId: string): Promise<number>;
  countByPartyId(partyId: string): Promise<number>;
}

export interface BrokerageSettingsRepository {
  get(): Promise<BrokerageSettings>;
  updateDefaultRate(defaultRatePercent: number): Promise<BrokerageSettings>;
}

export interface PricePinboardRepository {
  listAll(): Promise<PricePinboardEntry[]>;
  upsertByProductId(productId: string, pricePaise: number): Promise<PricePinboardEntry>;
  removeByProductId(productId: string): Promise<void>;
}

export interface QuantitySuggestionRepository {
  listRecent(limit?: number): Promise<QuantitySuggestion[]>;
  recordUsage(quantityValue: string, quantityUnit: string | null): Promise<QuantitySuggestion>;
}
