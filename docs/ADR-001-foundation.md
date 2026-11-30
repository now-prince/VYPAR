# ADR-001: WYPAR Technical Foundation & Architecture

**Status:** Accepted (Phase 1)  
**Date:** 2026-11-30

## 1. Context
WYPAR is a greenfield, local-first, mobile-first web application for recording goods traded between a Seller and a Buyer and retrieving those records by date, product, or party. Each browser/device stores its own data locally in IndexedDB with zero cloud backend, login, or telemetry.

## 2. Key Architectural Decisions

### 2.1 Layered Architecture
Responsibilities are separated into strict layers:
- `src/app/` & `src/components/` & `src/features/`: React UI and routing only; no direct IndexedDB queries.
- `src/services/`: Application use cases (implemented in Phase 2/3) orchestrating domain rules and repositories.
- `src/domain/`: Pure TypeScript models, Zod schemas, business rules, and calculations.
- `src/data/`: Dexie.js IndexedDB database, declarative schema migrations, and repository interfaces.
- `src/utils/`: Money, date, normalization, ID generation, and validation boundary helpers.

### 2.2 Money Representation (Integer Paise)
All monetary values (`rate`, `totalBill`, `brokerageAmountSnapshot`, `price`) are stored as **non-negative safe integers in paise** (`1 INR = 100 paise`). This prevents IEEE-754 floating-point drift during arithmetic and exports. Values are formatted for display as `₹` (`en-IN`) only at the UI/export boundary.

### 2.3 Date/Time & Timezone Safety
- Timestamps (`createdAt`, `updatedAt`, `archivedAt`) are captured as UTC ISO-8601 strings (`new Date().toISOString()`).
- Calendar and export queries use an explicit `localDateKey` (`YYYY-MM-DD`) derived in the user's local timezone via `date-fns`. `parseLocalDateKey` parses `YYYY-MM-DD` as local midnight rather than `new Date('YYYY-MM-DD')` (which parses as UTC midnight and shifts days in negative/positive offsets).

### 2.4 ID & Normalization Strategy
- Entities use UUID v4 strings via `crypto.randomUUID()`.
- `Product` and `Party` names store both display `name` (trimmed, collapsed whitespace) and `normalizedName` (lowercased) with unique IndexedDB indexes (`&normalizedName`) to prevent duplicate master records.

### 2.5 Persistence & Schema Versioning
- IndexedDB is accessed through `WyparDatabase` (Dexie.js, database name `wypar_db`).
- Schema versions are declared sequentially in `src/data/migrations/schemaVersions.ts` (`CURRENT_DB_VERSION = 1`).
- The database starts genuinely empty with **zero seeded records**.
- Small UI preferences (`PreferencesSchema`) are kept in `localStorage`; all structured records live in IndexedDB.

### 2.6 Validation & Error Boundary
- All external/user inputs pass through Zod schemas via `validateWithSchema`, throwing typed `AppError` instances (`VALIDATION_ERROR`, `DUPLICATE_ENTITY`, `NOT_FOUND`, `REFERENTIAL_INTEGRITY`, `DATABASE_ERROR`, `BACKUP_INVALID`, `CALCULATION_ERROR`).
