## 2026-08-24T16:14:55Z

/goal

You are the Implementation Worker for SpaceSync.
Your working directory is: /Users/roopalisingh/SpaceSync/.agents/worker_spacesync/
Project root: /Users/roopalisingh/SpaceSync

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Please read:
- /Users/roopalisingh/SpaceSync/.agents/ORIGINAL_REQUEST.md
- /Users/roopalisingh/SpaceSync/PROJECT.md
- /Users/roopalisingh/SpaceSync/TEST_INFRA.md
- /Users/roopalisingh/SpaceSync/design-scheme.md
- /Users/roopalisingh/SpaceSync/.agents/explorer_e2e/handoff.md
- /Users/roopalisingh/SpaceSync/.agents/explorer_kiosk_vision/handoff.md
- /Users/roopalisingh/SpaceSync/.agents/explorer_inv_print/handoff.md

Your implementation tasks:
1. **Scanner Kiosk (`app/scan/page.tsx`)**:
   - Fix API fetch route: change `/app/api/recognize-component` to `/api/recognize-component`.
   - Add offscreen canvas video frame capture in `handleAnalyzeComponentSnapshot` to extract genuine base64 JPEG snapshot data URL from the active `<video>` element.
   - Enhance Barcode Scanner Mode: add barcode input with instant Enter/Submit keypress handler (for handheld USB barcode scanners and keyboard entry), laser scan line visual animation, and instant lookup for Class 8A student barcodes (e.g. `STU-8A-001`, `STU-8A-001-ALEX`, `STU-8A-002`, `STU-8A-003`, `STU-8A-004`).
   - Enhance Admin PIN Modal (`8888`): when unlocked, display an interactive Kiosk Admin Override Panel with quick maintenance tools (Emergency Reset Stock, Quick Restock +5, Clear Active Checkouts, Re-lock Kiosk). Ensure invalid PINs (e.g. `1234`) trigger error feedback and maintain lock.

2. **Multimodal AI Vision API (`app/api/recognize-component/route.ts`)**:
   - Support both payload formats: `{ image: string, mimeType?: string }` and `{ itemName?: string, sku?: string, category?: string, imageBase64?: string }`.
   - Implement comprehensive technical knowledge base for all 5 pre-populated hardware items (ESP32, Arduino Uno, MPU6050, SG90, HC-SR04) returning exact part names, operating voltages (e.g. 3.3V, 5V, 4.8V-6V), structured pinouts arrays, handling instructions / warnings, and troubleshooting tips.
   - Include dynamic fallback generator for unrecognized or generic STEM hardware payloads.
   - Return structured JSON: `{ success: true, analysis: { partName, category, operatingVoltage, condition, pinouts, handlingWarnings, troubleshooting } }`.

3. **Real-Time Inventory (`app/inventory/page.tsx`)**:
   - Add `'POWER'` to category filter tabs `['ALL', 'MICROCONTROLLER', 'SENSOR', 'ACTUATOR', 'POWER']`.
   - Verify 4 dynamic metric cards, search filter, datasheet modal view, checkout & return state transitions, and Server-Sent Events sync (`/api/events`).

4. **Student ID Barcode Print Station (`app/print-barcode/page.tsx`)**:
   - Ensure exact ISO/IEC 7810 ID-1 standard dimensions (85.60mm × 53.98mm) in canvas aspect ratio and `@media print` CSS.
   - Support Code 128 (jsbarcode) and QR code (qrcode.react) generation with Dual Mode, Code 128, and QR toggles, plus Deep Space Dark and Studio Light PVC themes.

5. **E2E Test Suite Runner (`scripts/run-e2e-tests.ts`)**:
   - Implement the complete 60-point automated E2E test runner executing in CLI covering:
     * Tier 1: Feature Coverage (25 tests: TC-F01 to TC-F25 across R1-R5)
     * Tier 2: Boundary & Corner Cases (25 tests: TC-B01 to TC-B25 across R1-R5)
     * Tier 3: Cross-Feature Combinations (5 tests: TC-C01 to TC-C05)
     * Tier 4: Real-World Application Scenarios (5 tests: TC-S01 to TC-S05)
   - Add `"test:e2e": "tsx scripts/run-e2e-tests.ts"` or ensure runnable via `npx tsx scripts/run-e2e-tests.ts`.

6. **Publish `TEST_READY.md`**:
   - Create `/Users/roopalisingh/SpaceSync/TEST_READY.md` with test runner command and full coverage summary table.

7. **Verification & Handoff**:
   - Run `npx tsc --noEmit` and confirm 0 errors.
   - Run `npm run build` and confirm 0 errors.
   - Run `npx tsx scripts/run-e2e-tests.ts` and confirm 60/60 tests PASS.
   - Write `/Users/roopalisingh/SpaceSync/.agents/worker_spacesync/changes.md` and `/Users/roopalisingh/SpaceSync/.agents/worker_spacesync/handoff.md`.
   - Send completion message to orchestrator parent via `send_message`.
