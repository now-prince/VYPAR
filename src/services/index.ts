import {
  db,
  DexieBrokerageSettingsRepository,
  DexiePartyRepository,
  DexiePricePinboardRepository,
  DexieProductRepository,
  DexieQuantitySuggestionRepository,
  DexieTradeRepository,
  type WyparDatabase,
} from '../data';
import { BackupService } from './backup/backupService';
import { BrokerageService } from './brokerage/brokerageService';
import { ExportService } from './exports/exportService';
import { PartyService } from './parties/partyService';
import { PinboardService } from './pinboard/pinboardService';
import { ProductService } from './products/productService';
import { TradeService } from './trades/tradeService';

export interface AppServices {
  products: ProductService;
  parties: PartyService;
  trades: TradeService;
  brokerage: BrokerageService;
  pinboard: PinboardService;
  backup: BackupService;
  exports: ExportService;
}

export function createAppServices(database: WyparDatabase = db): AppServices {
  const productRepo = new DexieProductRepository(database);
  const partyRepo = new DexiePartyRepository(database);
  const tradeRepo = new DexieTradeRepository(database);
  const brokerageRepo = new DexieBrokerageSettingsRepository(database);
  const pinboardRepo = new DexiePricePinboardRepository(database);
  const suggestionRepo = new DexieQuantitySuggestionRepository(database);

  return {
    products: new ProductService(productRepo),
    parties: new PartyService(partyRepo),
    trades: new TradeService(tradeRepo, suggestionRepo, brokerageRepo),
    brokerage: new BrokerageService(brokerageRepo, tradeRepo),
    pinboard: new PinboardService(pinboardRepo),
    backup: new BackupService(database),
    exports: new ExportService(tradeRepo, productRepo, partyRepo, brokerageRepo),
  };
}

export const appServices = createAppServices();

export * from './backup/backupService';
export * from './brokerage/brokerageService';
export * from './exports/exportService';
export * from './parties/partyService';
export * from './pinboard/pinboardService';
export * from './products/productService';
export * from './trades/tradeService';
