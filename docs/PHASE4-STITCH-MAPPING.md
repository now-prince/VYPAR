# Phase 4 — Google Stitch Screen-to-Route & Control Mapping

## 1. Complete Screen-to-Route Mapping (All 21 Stitch Folders)

| Stitch Folder | Target Route / Component | Integration Role |
|---|---|---|
| `warm_espresso_minimal/DESIGN.md` | `src/styles/tokens.css`, `src/styles/global.css` | Core Warm Espresso Minimal palette, typography (`Sora`, `Manrope`), radii, and surface hierarchy |
| `warm_minimalist_trade_record/DESIGN1.1.md`, `DESIGN1.2.md` | `src/styles/tokens.css` | Supporting palette/typography reference |
| `home_dashboard/` | `/` (`HomePage.tsx`) + `AppShell.tsx` | Primary `+ New Trade` / `Add Trade` pill CTA, alternating `#FFF8F3`/`#F7ECE1` recent trade cards, floating pill bottom nav |
| `home_empty_state/` | `/` (`HomePage.tsx` empty state) | Centered circular icon badge + `"No trades recorded yet."` + primary Add Trade action |
| `new_trade/` | `/add-trade` & `/trades/:tradeId/edit` (`AddTradePage.tsx`) | Grouped `#F2ECE3` `24px`-radius sections (`Product`, `Seller`/`Buyer` with dark swap button, `Quantity`/`Unit`/`Rate`/`Total bill`, `Auto` pill, `Note` pill) |
| `new_trade_add_product_sheet/` | `EntityPicker.tsx` (Product inline create) | Inline search & create product interaction |
| `new_trade_add_party_sheet/` | `EntityPicker.tsx` (Seller/Buyer inline create) | Inline search & create party interaction |
| `new_trade_notes_sheet/` | `AddTradePage.tsx` (Note sheet) | Expandable/modal note editor |
| `trade_detail/` | `/trades/:tradeId` (`TradeDetailPage.tsx`) | Dark `#251914` hero card (Total bill, Quantity, Rate), `#F7ECE1` detail card, optional Note card, Edit & Delete actions |
| `trade_detail_delete_confirmation/` | `TradeDetailPage.tsx` (Delete modal) | Bottom-sheet confirmation modal (`Confirm Delete` / `Cancel`) |
| `calendar/` | `/calendar` (`CalendarPage.tsx`) | `#F5EFEB` `24px`-radius month grid with Prev/Today/Next controls, selected day highlight, trade indicator dots, day trade list |
| `calendar_empty_month/` | `/calendar` (`CalendarPage.tsx` empty state) | Calm empty day/month card |
| `party_ledger/` | `/party-ledger` (`PartyLedgerPage.tsx`) | Search bar, role filter pills (`All`, `Seller`, `Buyer`), party chips, and role-tagged trade cards |
| `more/` | `/more` (`MorePage.tsx`) | `#FAF6F0` rounded cards with `#2A1B14` icon tiles and chevron affordance |
| `records/` | `/more/records` (`RecordsPage.tsx`) | Search bar + date filter card + trade list |
| `records_empty_state/` | `/more/records` (`RecordsPage.tsx` empty state) | Calm empty state when no trades match |
| `products/` | `/more/products` (`ProductsPage.tsx`) | Inline add product card + search + product list |
| `product_detail_wheat_sharbati/` | `/more/products/:productId` (`ProductDetailPage.tsx`) | Product header + newest-first trade history list |
| `export/` | `/more/export` (`ExportPage.tsx`) | Monthly/Annual segmented toggle, period input, party selector, PDF/Excel segmented toggle, `Include brokerage` toggle, Generate CTA |
| `price_pinboard/` | `/more/pinboard` (`PinboardPage.tsx`) | 2-column warm tonal tile grid (`product name` + `₹ price`) + `+` trigger |
| `price_pinboard_add_edit_sheet/` | `PinboardPage.tsx` (Add/Edit sheet) | Bottom-sheet modal for adding/updating a product price |
| `brokerage/` | `/more/brokerage` (`BrokeragePage.tsx`) | `#F2EDE6` default rate card (`0.75%`), today/month summary card, and per-trade snapshot list |
| `settings/` | `/more/settings` (`SettingsPage.tsx`) | Grouped `#F2EDE6` cards for Backup, Restore, and `CLEAR`-confirmed data wipe |

## 2. PRD Precedence & Ambiguity Resolutions
Per PRD Section 4 ("If the references conflict with product requirements, follow this PRD"):
1. **Home (`home_dashboard` vs PRD §7.1):** Stitch `home_dashboard` includes a `Trading Progress` chart and header Pinboard/Settings buttons. PRD §7.1 explicitly prohibits charts, statistics, pinboard, or settings widgets on Home. **Resolution:** Keep Stitch's warm canvas, `+ Add Trade` CTA, and alternating recent trade cards; omit the `Trading Progress` chart and header shortcuts.
2. **Add Trade Labels (`new_trade` vs PRD §7.2):** Stitch uses `Seller (Supplier)`, `Buyer (Purchaser)`, and `Rate (₹ per unit)`. PRD §7.2 mandates exact single-word labels `Seller`, `Buyer`, and `Rate`. **Resolution:** Use Stitch's grouped card layout and swap button, with exact PRD labels `Seller`, `Buyer`, and `Rate`.
3. **More Menu (`more` vs PRD §5):** Stitch `more/code.html` lists 5 items and omits `Price Pinboard`. PRD §5 specifies 6 items in `More` (Records, Export, Price Pinboard, Brokerage, Products, Settings). **Resolution:** Include all 6 items in `More` using Stitch's `#FAF6F0` + `#2A1B14` card design.
4. **No Mock Data:** All sample names/numbers in Stitch HTML (`Wheat (Sharbati)`, `Mahesh Traders`, etc.) are replaced with live IndexedDB data.
