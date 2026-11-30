# WYPAR — GREENFIELD PRODUCT REQUIREMENTS & PHASED IMPLEMENTATION PLAN
Version 1.1 | New project from zero | Five mandatory phases | Aligned with Stitch UI Brief v1.1

## 0. PROJECT RESET: THIS IS A NEW BUILD

Build **WYPAR** from scratch. Treat this as a completely new project with an empty repository and an empty database.

There is no previous application, no previous source code, no existing database, no existing user data and no legacy implementation to preserve. Do not search for, assume, import or refer to a previous app or previous files. Do not reuse old project assumptions unless explicitly stated in this document.

Do not create sample/demo products, parties, trades, prices or brokerage records. The first launch must have a genuinely empty database.

The build must proceed through the five phases below. Do not jump ahead. Complete the current phase, report its deliverables and test results, and wait for explicit approval before starting the next phase.

## 1. PRODUCT DEFINITION

### Product
Name: **WYPAR** (brand spelling: W-Y-P-A-R).

### Purpose
A minimalist, mobile-first web app for recording goods traded/transferred between a Seller and a Buyer, and retrieving those records by date, product or party.

### Primary user workflow
1. Open Home.
2. Tap the single prominent **+ Add Trade** action.
3. Select or create Product.
4. Select or create Seller.
5. Select or create Buyer.
6. Enter Quantity, Rate and Total bill.
7. Optionally add a note.
8. Save.
9. Find the trade later through Calendar, Party Ledger, Records or Product history.

The product is a practical record-keeping tool, not an ERP, accounting suite, CRM or invoicing platform.

## 2. PRODUCT PRINCIPLES — NON-NEGOTIABLE

- Functionality and data correctness are the highest priority.
- UI is minimalist, premium, warm and highly usable.
- Show only what the user needs for the current task.
- Do not add features or fields that are not specified.
- No login, account system, cloud database, server-side user records or user profile.
- No user name/avatar/profile block.
- No location/address/GPS/map features.
- No GST number, dispatch sector, truck number, slip number, beverage slip, invoice number, payment received field or payment processing.
- No random tags, hashtags, arbitrary badges, decorative arrows, filler labels or verbose helper copy.
- No sample/demo records.
- Do not make brokerage a Home feature or primary navigation item.
- Export, Brokerage and Price Pinboard are secondary utilities.
- Every trade is an independent immutable-in-identity record. Never merge trades because fields/date are identical.
- Product and Party are reusable master records.
- All important data operations must be reliable and validated.
- Never silently discard user data.
- Do not report a phase as complete unless its acceptance criteria pass.

## 3. TECHNOLOGY STACK

Use a simple, maintainable stack appropriate for a small personal-use web app.

Recommended stack:
- **Frontend:** React + TypeScript.
- **Build tooling:** Vite.
- **Styling:** CSS Modules or a well-organized global design-token stylesheet. Avoid a large UI framework that forces generic styling.
- **Persistence:** IndexedDB using Dexie.js (or an equally reliable IndexedDB wrapper).
- **Validation:** Zod or equivalent schema validation at data boundaries.
- **Date handling:** date-fns or equivalent, with explicit local-date handling.
- **Icons:** Lucide icons, consistent stroke weight.
- **PDF export:** a maintained browser-compatible PDF library.
- **Excel export:** SheetJS or ExcelJS, selected based on browser support and output quality.
- **Testing:** Vitest for unit/integration tests; Playwright for browser end-to-end tests.
- **Hosting:** static hosting such as Cloudflare Pages, Netlify or Vercel. The chosen host serves the app only; it does not store trade records.

Do not introduce a backend or cloud database. Do not add Firebase, Supabase, authentication, analytics, telemetry or remote sync.

If a recommended library is unsuitable, explain the reason and propose the smallest equivalent change before proceeding.

### Important deployment/data distinction
The hosted website contains the application code. Each browser/device stores its own data in its own IndexedDB database. Hosting the app does NOT synchronize data between phones or users. Backup/export and restore are essential. Do not imply that several phones share one database.

### Architecture boundaries
Keep these responsibilities separate:
- UI components and pages
- Application/use-case services
- Domain rules and calculations
- IndexedDB persistence/repositories
- Export generation
- Validation and date/number utilities

UI components must not directly contain all database logic. Avoid one giant component or one giant file.

## 4. DESIGN SYSTEM

The user supplies TWO visual references: (1) the warm palette/style board and (2) a multi-screen mobile UI reference showing category icons, section grouping, rounded panels, search/selection controls and alternating light/dark surfaces. Both inform the design system. The second reference is a visual grammar reference only; do not copy its profile greeting, dashboard statistics, contracts, shipment statuses, origin fields or other features that WYPAR does not have.

Core palette:
- Espresso: **#1C110C**
- Muted brown: **#705B40**
- Warm peach: **#F2D5B3**
- Soft cream: **#EAE0D5**

Build a richer tonal system using shades/tints derived from these families (espresso, brown, peach and cream). Use the expanded token palette in the matching WYPAR Google Stitch UI Brief v1.1. The interface should use several coordinated tones from these families to create depth and contrast, not only four flat colors. Do not introduce unrelated bright hues or generic SaaS gradients.

Typography:
- Sora for headings.
- Manrope for body text and labels.
- Use sensible fallbacks.

Visual language:
- Warm, premium, extremely clean and minimalist.
- Very rounded corners, consistent radii and softly rounded sheets/dialogs.
- Fine warm borders, restrained shadows, deliberate whitespace.
- Category icons should clarify section identity; use one consistent outline icon family and do not decorate every row.
- Group related form fields and controls into clear rounded sections.
- Alternate light cream surfaces and deep espresso surfaces selectively to create visual rhythm.
- Use multiple tones from the same palette families while maintaining readable contrast.
- Different screens should have their own appropriate composition; do not repeat the same card grid everywhere.
- Mobile-first, polished desktop adaptation.
- No profile/avatar/greeting, random tags, fake metrics, shipment statuses, GST/dispatch/slip fields or decorative filler.
- Do not invent UI elements to fill empty space.

The WYPAR Google Stitch UI Brief v1.1 and generated Stitch files will be supplied for Phase 4. Until then, implement a minimal functional UI using these design tokens. During Phase 4, the Stitch brief is the source of visual design; this PRD remains the source of product behavior, data model, calculations, persistence and feature scope. If the references conflict with product requirements, follow this PRD.

## 5. INFORMATION ARCHITECTURE

### Primary navigation
Five destinations:
1. Home
2. Calendar
3. Central plus button: Add Trade
4. Party Ledger
5. More

Mobile bottom navigation:
- Icon-led, no persistent text labels.
- Accessible names for screen readers.
- Warm translucent cream surface, subtle blur only if legibility remains excellent.
- Fine border, restrained shadow, rounded ends.
- Safe-area spacing and comfortable touch targets.
- Central plus action is visually distinct but integrated.
- Navigation must not cover form buttons or content.

Desktop may use a compact sidebar or top navigation, maintaining the same hierarchy.

### More contains
- Records
- Export
- Price Pinboard
- Brokerage
- Products
- Settings

No brokerage or export cards on Home. No Price Pinboard tile in the Home header.

## 6. DATA MODEL AND BUSINESS RULES

Use stable IDs (UUIDs or equivalent). Store timestamps as ISO strings or numeric epoch values consistently. Store money as integer paise where practical to avoid floating-point currency errors; format for display as ₹. Document the chosen representation.

### Product
- id
- name
- normalizedName (for duplicate detection)
- createdAt
- updatedAt
- archivedAt (nullable; archive instead of destructive deletion if referenced by trades)

Product names should be unique after trimming and case/whitespace normalization. Do not silently create duplicates.

### Party
- id
- name
- normalizedName
- createdAt
- updatedAt
- archivedAt (nullable)

Party names should be unique after trimming and case/whitespace normalization. Do not add GST or location fields.

### Trade
- id
- productId
- sellerPartyId
- buyerPartyId
- quantityValue (user-entered quantity representation)
- quantityUnit (free text; nullable if user uses a plain quantity string)
- quantityDisplay (preserve exact user-facing value if needed)
- rate (numeric money value)
- totalBill (numeric money value)
- calculationMode (manual | auto)
- note (nullable)
- createdAt (timestamp captured automatically at save)
- updatedAt
- brokerageRateSnapshot (percentage used for this trade, nullable if brokerage is not applied)
- brokerageAmountSnapshot (calculated value, nullable)

Rules:
- Seller and Buyer must be different parties unless a deliberate business reason is established; validate and explain if same party is selected.
- Product, Seller, Buyer, Quantity, Rate and Total bill are required.
- Date/time is generated automatically at save; do not ask user to enter it in the normal Add Trade form.
- Do not show date/time in the Add Trade UI.
- No payment received field.
- No truck, dispatch, slip, GST or invoice fields.
- A note is optional and hidden behind a small note action.
- Editing a trade updates its updatedAt but does not change createdAt.
- Deleting a trade requires confirmation.
- Deleting/archiving a product or party must not orphan historical trades. Use archive/soft-delete or prevent deletion while referenced.
- Trades must never be merged or deduplicated.

### Reusable quantity values
- User may enter quantity and unit freely.
- Save previously used quantity/unit combinations as reusable suggestions.
- Show suggestions in a compact picker when entering quantity.
- Do not hard-code a restrictive unit list.
- Do not force all quantities to be numeric if the real-world unit/value needs a text representation; however, Auto total must only calculate when quantity can be parsed unambiguously.

### Brokerage settings
- Default brokerage rate: **0.75%**.
- User can change the default.
- For a trade where brokerage is calculated, store the rate and amount snapshot on that trade.
- Changing the default rate must not retroactively change historical trade brokerage.
- Brokerage is a calculation only, not a payment, receipt or accounting ledger.
- Formula: trade total bill × applicable brokerage percentage.
- Use consistent rounding to paise.
- Brokerage appears only in the Brokerage utility and optionally in exports when the user enables it.

### Price Pinboard
- One current price per product.
- Fields: productId, price, updatedAt.
- Add/edit form asks only Product and Price.
- Display tiles contain only product name and ₹ price.
- Two columns on common mobile widths; one column if needed to prevent overflow.
- No party, date, quantity, unit, grade, quality, location, notes, chart or trend.
- Pinboard price must never alter trade rate or total bill.

### Preferences
Store only small UI preferences in localStorage if useful. Structured records belong in IndexedDB.

## 7. FEATURE REQUIREMENTS

### 7.1 Home
- One prominent **+ Add Trade** action.
- Recent trades, newest first, only when trades exist.
- A recent row shows product, Seller → Buyer, total bill and short date.
- No brokerage, charts, statistics, calendar preview, pinboard or export widgets.
- Empty state: simple and restrained, with Add Trade action.
- No user name/avatar.

### 7.2 Add Trade
Fields in exact order:
1. Product
2. Seller
3. Buyer
4. Quantity
5. Rate
6. Total bill

Interactions:
- Product selector: search existing and create new inline.
- Seller/Buyer selectors: search existing and create new inline.
- Use the single-word labels Seller and Buyer.
- Quantity: type freely; previously used values become selectable suggestions.
- Rate: label exactly **Rate**. No “per unit”, currency brackets or explanatory text in label.
- Total bill: manual entry by default.
- A small **Auto** control toggles calculation using quantity × rate, only when numeric quantity and rate are valid and compatible.
- If quantity cannot be parsed safely, Auto must be disabled or show a concise validation message. Never calculate a wrong amount silently.
- No payment received.
- Notes are hidden behind a small icon/action and opened in a compact sheet.
- No brokerage calculation in Add Trade.
- No date/time field or visible “Today / time” label.
- No field numbering, helper paragraphs, favorite badges, status labels or filler.
- Save action is simply **Save** or a check icon with accessible label.
- Validate all required values before save.
- Prevent accidental double submission.
- On success, persist exactly one trade and show concise feedback.

### 7.3 Calendar
- Monthly calendar with previous/next month navigation.
- Correct weekday alignment, leap years, month/year transitions.
- Trade indicators only on dates with trades.
- Selected day has a clear restrained state.
- Selected-day trade list below.
- Trade rows open Trade Detail.
- Short date formats.
- No dispatch/sector icon or extra metadata.
- Empty month/day states should be calm and concise.
- Store/query dates in a timezone-safe way. Compare local calendar dates using explicit local date keys (YYYY-MM-DD) derived from saved timestamps; avoid parsing date-only strings as UTC and shifting a day.
- Test daylight-saving/timezone boundaries where applicable.

### 7.4 Party Ledger
This is a party-centric history, not a GST or statutory accounting ledger.
- Searchable party list.
- Selecting a party shows all trades where party is Seller OR Buyer.
- Clearly show whether the selected party was Seller or Buyer.
- Show counterpart party, product, quantity, rate, total bill and short date.
- Newest first.
- Do not show GST, dispatch sector, truck, slip, invoice or payment fields.
- Notes only in Trade Detail, not list rows.
- Do not add complex accounting balances unless explicitly requested later.

### 7.5 Records
- Search all trades by product or party.
- Optional compact date filtering.
- Newest first.
- Each trade remains separate.
- Open Trade Detail from any row.

### 7.6 Trade Detail
- Product, Seller, Buyer, Quantity, Rate, Total bill and date/time.
- Show note at the bottom only if one exists.
- Edit and Delete actions.
- Delete confirmation.
- No invoice/dispatch/GST identifiers.

### 7.7 Products
- Searchable master list.
- Create product.
- Prevent duplicate normalized names.
- Product detail lists every trade for that product, newest first.
- Do not merge trades.

### 7.8 Export
Secondary utility, accessed from More.
Workflow:
1. Choose Monthly or Annual.
2. Choose period.
3. Show parties with at least one trade in that period.
4. Select a party.
5. Choose PDF or Excel.
6. Toggle Include brokerage on/off.
7. Generate party-specific report.

Include all trades where selected party is Seller OR Buyer. Do not duplicate a trade if selected party appears in both roles (same-party trades should normally be prevented).

Report columns in order:
1. Serial number
2. Date
3. Seller
4. Buyer
5. Product
6. Quantity
7. Unit
8. Rate (₹)
9. Total bill (₹)
10. Brokerage (₹), only if enabled

Requirements:
- Clear title, party name, period and generated date.
- Totals at bottom.
- Numeric Excel cells, readable widths, header formatting, frozen header if supported.
- PDF should be print-friendly, with repeated table headers across pages.
- No GST, transport, slip or truck fields.
- If brokerage is excluded, omit the brokerage column entirely.
- Empty period/party state must not create an empty misleading report.

### 7.9 Price Pinboard
- More only.
- Two-column grid on common phone widths; one column if necessary.
- Each tile ONLY product name and current ₹ price.
- Add/edit asks only Product and Price.
- One current price per product.
- No sample data.
- No link to trade rate calculations.

### 7.10 Brokerage
- More only.
- Default 0.75%.
- Editable default.
- Store per-trade rate/amount snapshots.
- Period totals (daily/monthly) where useful.
- No charts by default.
- No Home visibility.
- No payment processing or claim that calculated brokerage is collected money.

### 7.11 Settings
- Backup data.
- Restore data.
- Clear all data with strong confirmation.
- Concise preferences only.
- No account/profile/login.
- No verbose security/privacy claims.

## 8. PHASED DELIVERY — FIVE MANDATORY PHASES

Do not begin all phases in one run. Each phase ends with a written report, test evidence and explicit user approval gate.

### PHASE 1 — PROJECT FOUNDATION, ARCHITECTURE AND DATA DESIGN

Goal: establish the correct technical foundation before building features.

Tasks:
1. Initialize a clean React + TypeScript + Vite project.
2. Establish linting, formatting, TypeScript strict mode and test setup.
3. Define domain types and schemas for Product, Party, Trade, Brokerage settings, Price Pinboard and Preferences.
4. Design IndexedDB schema/versioning and repository boundaries.
5. Define money representation, date/time rules, ID strategy and normalization rules.
6. Define application architecture and folder structure.
7. Define routing and navigation skeleton.
8. Define the four-color design tokens and typography tokens from this PRD.
9. Add a clear error-handling strategy and data validation boundary.
10. Write a short architecture decision record documenting key choices.

Suggested structure (adapt only with a clear reason):
```text
src/
  app/
    App.tsx
    router.tsx
  components/
    navigation/
    ui/
    trade/
    products/
    parties/
    calendar/
  features/
    home/
    add-trade/
    calendar/
    party-ledger/
    records/
    products/
    export/
    pinboard/
    brokerage/
    settings/
  domain/
    models/
    rules/
    calculations/
  data/
    db/
    repositories/
    migrations/
  services/
    trades/
    products/
    parties/
    exports/
    backup/
  utils/
    dates/
    money/
    normalization/
    validation/
  styles/
    tokens.css
    global.css
  tests/
```

Phase 1 acceptance:
- App runs locally.
- TypeScript strict checks pass.
- IndexedDB database can be created and reopened.
- Schema versioning/migration mechanism exists.
- No seeded records.
- Core domain schemas are tested.
- Architecture report is delivered.
- No full feature implementation yet.

STOP and request approval.

### PHASE 2 — FUNCTIONAL FOUNDATION AND CORE DATA OPERATIONS

Goal: build the underlying data layer and the smallest working application foundation.

Tasks:
1. Implement IndexedDB tables and repositories.
2. Implement create/read/update/archive operations for Products and Parties.
3. Implement create/read/update/delete operations for Trades.
4. Implement duplicate detection for Product and Party names.
5. Implement reusable quantity suggestions.
6. Implement trade validation and money conversion/rounding.
7. Implement safe local date/time capture and date-key utilities.
8. Implement brokerage settings and per-trade snapshot calculation service.
9. Implement Price Pinboard repository and current-price-per-product rule.
10. Implement backup/restore file format with schema version and validation.
11. Implement basic routing/navigation shell and minimal placeholder screens.
12. Add unit tests for domain rules and repository behavior.

Phase 2 acceptance:
- All entities persist after refresh and browser restart.
- Create/read/update/delete behavior works as specified.
- No duplicate trade merging.
- Product/Party references cannot be orphaned by deletion.
- Backup can be created and restored in a clean test database.
- Invalid backup is rejected without damaging current data.
- No seeded data.
- Unit tests pass.

STOP and request approval.

### PHASE 3 — COMPLETE FUNCTIONAL APPLICATION

Goal: implement all user-facing functionality using the real services and database. Functionality must be complete before visual Stitch integration.

Tasks:
1. Home with Add Trade and recent trades.
2. Complete Add Trade workflow and inline Product/Party creation.
3. Quantity suggestion picker.
4. Manual Total bill and safe Auto calculation.
5. Notes sheet and note persistence.
6. Trade Detail, Edit and Delete confirmation.
7. Calendar month navigation and selected-day trade retrieval.
8. Party Ledger with Seller/Buyer role clarity.
9. Records search and date filtering.
10. Product list, search and Product Detail history.
11. Export Monthly/Annual → period → party → PDF/Excel workflow.
12. Brokerage utility with 0.75% default and historical snapshots.
13. Price Pinboard with product/price-only tiles.
14. Settings backup, restore and clear-data flow.
15. Loading, empty, validation, error and success states.
16. Connect every visible control to a real action. No inert buttons.
17. Add integration and end-to-end tests for complete workflows.

Critical functional test cases:
- Add a new Product and use it in a trade.
- Add a new Party and use it as Seller/Buyer.
- Reuse existing Product/Party.
- Save two identical-looking trades and verify both remain separate.
- Verify quantity suggestions are reusable.
- Verify Auto calculation with valid numeric quantity/rate.
- Verify Auto does not calculate invalid/text quantities incorrectly.
- Verify note appears only in Trade Detail.
- Verify trade date is automatically captured and local calendar day is correct.
- Verify Calendar shows only dates with actual trades.
- Verify Party Ledger includes both Seller and Buyer roles.
- Verify Product Detail shows all matching trades.
- Verify brokerage snapshots do not change after default rate changes.
- Verify Price Pinboard never changes trade rates.
- Verify Monthly and Annual export party filtering.
- Verify export includes selected party as Seller OR Buyer.
- Verify brokerage column is absent when toggle is off.
- Verify backup/restore preserves all records and settings.
- Verify clear-data requires explicit confirmation.

Phase 3 acceptance:
- Every feature works against real IndexedDB data.
- No placeholder/inert buttons.
- No demo data.
- All core integration and E2E tests pass.
- All known issues documented.
- A functional walkthrough is delivered.

STOP and request approval.

### PHASE 4 — STITCH DESIGN INTEGRATION

Goal: connect the approved Google Stitch UI to the already working Phase 3 application without breaking business logic or persistence.

Inputs supplied by the user:
- The separate WYPAR Google Stitch UI brief.
- The palette reference image.
- All HTML/CSS/assets/screens generated by Google Stitch.

Before integration:
1. Inspect every Stitch file and asset.
2. Inventory screens, components, CSS, fonts, icons and interaction states.
3. Map each Stitch screen to the corresponding existing app route/feature.
4. Map each visual control to the existing Phase 3 service/use case.
5. Identify duplicate/conflicting components and CSS naming collisions.
6. Produce a screen-to-route and control-to-action mapping table before making changes.

Integration rules:
- Stitch is the source of visual design.
- The Phase 3 app is the source of business logic, data model, validation and persistence.
- Do not replace the application with static Stitch HTML.
- Do not discard or rewrite working services merely to match markup.
- Refactor components where needed, but preserve tested domain logic and repository APIs.
- Rebuild Stitch screens as reusable React components using the existing app data and actions.
- Connect every input, button, selector, navigation item, dialog and sheet to real state/actions.
- Preserve accessible labels and keyboard behavior.
- Keep shared design tokens in one place.
- Scope CSS carefully to avoid global style leakage.
- Use the supplied assets and fonts correctly; do not substitute a different visual direction without approval.
- Do not introduce new features or fields during visual integration.
- Maintain responsive layouts and safe-area behavior.
- Do not show mock data in the real application.

Required mapping example:
```text
Stitch Add Trade screen
  Product selector -> product search/create service
  Seller selector -> party search/create service
  Buyer selector -> party search/create service
  Quantity -> quantity suggestion service
  Rate -> trade form state
  Total bill -> manual input / Auto calculation service
  Notes icon -> notes sheet state
  Save -> validated createTrade use case
```

Integration process:
1. Integrate one screen at a time, beginning with navigation shell and Home.
2. Connect the screen to actual Phase 3 data/actions.
3. Test that screen at mobile and desktop sizes.
4. Run regression tests.
5. Only then move to the next screen.
6. Repeat until all Stitch screens are integrated.
7. Compare implementation against the supplied Stitch screenshots and correct spacing, colors, typography, radii and component states.

Phase 4 acceptance:
- Every Stitch screen has a matching real application route/state.
- Every visible control is connected to a real action.
- No static/mock data replaces IndexedDB data.
- All Phase 3 tests still pass.
- No business logic has been lost.
- Visual comparison against Stitch references is reviewed.
- Mobile and desktop layouts work.
- Screen-to-action mapping is complete.

STOP and request approval.

### PHASE 5 — FULL QA, HARDENING AND HOSTING

Goal: make the application reliable and ready for actual use.

Testing:
1. Run all unit, integration and E2E tests.
2. Test every button, icon action, input, dropdown, dialog, sheet, navigation destination and export action.
3. Test empty states and populated states.
4. Test invalid inputs, duplicate names, large amounts and decimal rounding.
5. Test refresh and browser restart persistence.
6. Test backup, restore, invalid backup and clear-data confirmation.
7. Test calendar month/year boundaries, leap years and timezone/local-date behavior.
8. Test PDF and Excel content, totals, formatting and multi-page output.
9. Test brokerage snapshots after changing default rate.
10. Test mobile viewport sizes, tablet and desktop.
11. Test keyboard navigation, focus states, contrast and screen-reader labels.
12. Test offline behavior after the app has been loaded/cached if PWA/offline support is implemented.
13. Inspect browser console and network requests. Confirm no trade data is sent to remote services.
14. Fix all critical/high defects and regression-test fixes.
15. Run a final production build.

Data safety:
- Confirm IndexedDB schema/version and migration behavior.
- Confirm backup can restore all required data.
- Confirm no destructive clear/reset runs automatically.
- Explain that each browser/device has a separate database.
- Recommend users export backups regularly.
- Do not promise recovery if browser storage is manually cleared or evicted.

Hosting:
- Choose static hosting.
- Configure production build and environment.
- Do not add a cloud database.
- Confirm the app can be installed/used on mobile if PWA support is implemented.
- Test the deployed URL on a real phone.
- Confirm app updates do not reset IndexedDB.
- Document deployment and rollback steps.

Phase 5 acceptance:
- All tests pass.
- No known critical/high defects.
- No inert controls.
- No console errors in normal flows.
- Data survives refresh/reopen.
- Backup/restore verified.
- Export files verified.
- Production build succeeds.
- Deployed app is tested on phone and desktop.
- User receives concise operating, backup and deployment instructions.

STOP and present final sign-off report.

## 9. TESTING AND QUALITY GATES

Use explicit pass/fail checklists, not statements such as “looks good”.

A feature is complete only if:
- UI renders correctly.
- Input validation works.
- Data persists correctly.
- Errors are handled.
- Empty state works.
- Relevant actions are tested.
- Mobile layout works.
- Regression tests pass.

For each phase report:
- What was implemented.
- Files/modules created or changed.
- Tests run and results.
- Known defects or limitations.
- Data/persistence impact.
- What is explicitly not yet implemented.
- Request approval to continue.

Never claim “100% error-free”. Report actual test coverage and known limitations honestly.

## 10. REQUIRED COMMANDS FOR THE USER TO GIVE ANTIGRAVITY

Use one command at a time. Paste the PRD into the project context first.

### Start — Phase 1
“Read the entire WYPAR phased PRD. This is a completely new greenfield project. Execute PHASE 1 ONLY. Do not implement Phase 2 or later. Do not seed demo data. Follow the stack, architecture and acceptance criteria. Run the required checks and provide the Phase 1 report. Stop and wait for my approval.”

### Phase 2
“Execute PHASE 2 ONLY from the WYPAR PRD. Build and test the functional data foundation. Do not start Phase 3. Do not add sample data. Preserve the architecture and report test results. Stop for approval.”

### Phase 3
“Execute PHASE 3 ONLY from the WYPAR PRD. Complete every specified feature and connect every visible control to real functionality and IndexedDB. Run the specified integration and end-to-end tests. Do not begin Stitch visual integration yet. Report all failures honestly and stop for approval.”

### Phase 4
“Execute PHASE 4 ONLY. I am supplying the approved WYPAR Google Stitch HTML/CSS/assets and reference image. Audit all Stitch files, create the screen-to-route and control-to-action mapping, then integrate one screen at a time into the working Phase 3 application. Stitch is the visual source; existing Phase 3 business logic and IndexedDB are the functional source. Do not replace the app with static HTML or break working functionality. Run regression tests after each screen. Stop for approval.”

### Phase 5
“Execute PHASE 5 ONLY. Perform full functional, regression, data persistence, backup/restore, export, responsive, accessibility and production testing. Fix defects, verify the production build and deploy as a static web app without adding a cloud database. Test the deployed app. Provide final sign-off, known limitations, backup instructions and deployment details.”

## 11. DEFINITION OF DONE

WYPAR is ready only when:
- The app starts with an empty database.
- Add Trade is fast and reliable.
- Products and parties are reusable.
- Calendar, Party Ledger, Records and Product history retrieve correct trades.
- Each trade remains independent.
- Brokerage calculations and historical snapshots are correct.
- Price Pinboard is independent from trade rates.
- Monthly/Annual party-specific PDF and Excel exports are correct.
- Backup and restore work.
- Every UI control works.
- The final interface matches the supplied Stitch design and remains minimal.
- The app works on mobile and desktop.
- Static hosting is deployed and verified.
- No cloud database, login or remote trade-data storage has been introduced.
