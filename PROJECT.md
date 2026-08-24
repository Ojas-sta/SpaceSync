# Project: SpaceSync — STEM Lab Kiosk & Inventory Management System

## Architecture
SpaceSync is a high-performance, production-ready STEM Lab Kiosk and Inventory Management Web Application built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase (with hybrid fallback demo data store), AI Multimodal Vision API, and Apple Design Scheme styling.

### Subsystems & Module Boundaries
1. **Presentation & Glassmorphism Theme Layer** (`app/globals.css`, `tailwind.config.js`, `design-scheme.md`):
   - Deep Space Glass theme token `#0A0F1D`, translucent backdrops with `-webkit-backdrop-filter: blur(20px)`, spring physics animations (damping 1.0, response 0.3-0.4), direct pointer tracking, responsive feedback.
   - Shared Header & Navigation Bar (`components/Navbar.tsx`).
2. **Scanner Kiosk Subsystem** (`app/scan/page.tsx`):
   - Live camera view with simulated & client-side student face recognition reticle and canvas snapshot capture.
   - Barcode (Code 128) and QR code scanner fallback with laser scan animation and instant lookup matching Class 8A student directory (`lib/seed-data.ts`).
   - Shared Kiosk Admin PIN lock modal (PIN `8888`) unlocking Admin Override Panel (Emergency Reset Stock, Quick Restock +5, Clear Active Checkouts, Re-lock Station).
3. **Multimodal AI Vision Subsystem** (`app/api/recognize-component/route.ts`):
   - Vision analysis processing base64 image snapshots of STEM components.
   - Returns structured JSON: `partName`, `operatingVoltage`, `pinouts`, `handlingWarnings`, `troubleshooting`.
   - Complete technical knowledge base for 5 seed components (ESP32, Arduino Uno, MPU6050, SG90 Servo, HC-SR04 Ultrasonic) and dynamic fallback inference.
4. **Real-Time Inventory & SSE Checkout Stream** (`app/inventory/page.tsx`, `app/api/events/route.ts`):
   - Inventory dashboard tracking metrics (Total Items, Total Quantity, Available Units, Active Checkouts, Overdue Loans).
   - Category filtering (`ALL`, `MICROCONTROLLER`, `SENSOR`, `ACTUATOR`, `POWER`).
   - Real-time Server-Sent Events (`/api/events`) pushing checkout and stock events.
   - Component details modal with pinout summary and datasheet PDF viewer link.
   - Add new component & interactive checkout/check-in operations.
5. **Student ID Barcode Print Station** (`app/print-barcode/page.tsx`):
   - ISO/IEC 7810 ID-1 (CR80) standard dimension canvas (85.60mm × 53.98mm).
   - High-DPI Code 128 linear barcodes (via `jsbarcode`) and QR codes (via `qrcode.react`).
   - Card theme selection (Deep Space Dark vs Studio Light PVC) and `@media print` CSS.
6. **Automated Verification & Test Harnesses** (`scripts/run-e2e-tests.ts`, `scripts/adversarial-stress-test.ts`, `scripts/verify-invariants.ts`):
   - 60-Point Opaque-Box E2E Suite (Tiers 1-4).
   - 27-Point Adversarial Hardening Suite.
   - 21-Proof Invariant & 60,000-cycle fuzzing suite.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Core Infrastructure & Theme | Next.js 14, Tailwind tokens, Supabase client/store, Seed Catalog | None | DONE |
| 2 | Live Scanner Kiosk & Admin PIN | `/app/scan/page.tsx`, Camera reticle, Student check-in, Admin PIN 8888 | M1 | DONE |
| 3 | Multimodal AI Vision Component API | `/app/api/recognize-component/route.ts`, JSON schema, fallback parsing | M1 | DONE |
| 4 | Real-Time Hardware Inventory & SSE | `/app/inventory/page.tsx`, `/app/api/events/route.ts`, checkout flows | M1 | DONE |
| 5 | Student ID Barcode Print Station | `/app/print-barcode/page.tsx`, ISO CR80 dimensions, Code 128/QR | M1 | DONE |
| 6 | E2E Testing Suite & Forensic Gate | Tiers 1-4 opaque-box tests, Tier 5 adversarial checks, Forensic audit | M1-M5 | DONE |

## Verification Summary
- `npx tsc --noEmit`: 0 errors (100% clean)
- `npm run build`: 7/7 routes compiled cleanly
- `npm run test:e2e`: 60/60 tests PASSED (100% pass rate)
- `npx tsx scripts/adversarial-stress-test.ts`: 27/27 checks PASSED
- `npx tsx scripts/verify-invariants.ts`: 21/21 invariant proofs PASSED
- Forensic Integrity Audit: CLEAN (Zero integrity violations)
- Independent Reviewers: 2/2 APPROVED
