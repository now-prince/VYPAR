import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { AppShell } from '../components/navigation/AppShell';
import { AddTradePage } from '../features/add-trade/AddTradePage';
import { BrokeragePage } from '../features/brokerage/BrokeragePage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { ExportPage } from '../features/export/ExportPage';
import { HomePage } from '../features/home/HomePage';
import { MorePage } from '../features/more/MorePage';
import { PartyLedgerPage } from '../features/party-ledger/PartyLedgerPage';
import { PinboardPage } from '../features/pinboard/PinboardPage';
import { ProductDetailPage } from '../features/products/ProductDetailPage';
import { ProductsPage } from '../features/products/ProductsPage';
import { RecordsPage } from '../features/records/RecordsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TradeDetailPage } from '../features/trades/TradeDetailPage';

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'add-trade', element: <AddTradePage /> },
      { path: 'party-ledger', element: <PartyLedgerPage /> },
      { path: 'trades/:tradeId', element: <TradeDetailPage /> },
      { path: 'trades/:tradeId/edit', element: <AddTradePage /> },
      { path: 'more', element: <MorePage /> },
      { path: 'more/records', element: <RecordsPage /> },
      { path: 'more/export', element: <ExportPage /> },
      { path: 'more/pinboard', element: <PinboardPage /> },
      { path: 'more/brokerage', element: <BrokeragePage /> },
      { path: 'more/products', element: <ProductsPage /> },
      { path: 'more/products/:productId', element: <ProductDetailPage /> },
      { path: 'more/settings', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
