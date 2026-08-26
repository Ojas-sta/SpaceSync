# Milestone 2 — Ideas: Design Scheme, Flows & Security Model

> Scope: architectural design scheme, UI/UX interaction flows, security PIN hierarchy,
> dual-barcode binding logic, AI vision inspection flow.
> Companion visual spec: [`../design-scheme.md`](../design-scheme.md) (Apple Pitch Black
> Glassmorphism token system, implemented in `app/globals.css`).

---

## 1. Architectural Design Scheme (idea space → decision)

| Idea considered | Verdict | Reason |
|---|---|---|
| Native kiosk app (Electron/Tauri) | ❌ Rejected | Deployment friction in a school lab; browser already exposes `getUserMedia` |
| Next.js 14 App Router SPA + route handlers | ✅ Chosen | One deployable, server SSE route (`app/api/events/route.ts`), strict TypeScript end-to-end |
| WebSockets for live stock | ❌ Rejected | SSE over `GET /api/events` is one-way by nature (server→client broadcast), auto-reconnects for free via `EventSource` |
| Cloud vision API for component recognition | ❌ Rejected | Zero-key requirement; deterministic heuristic matcher against the seed catalog is reproducible and offline-safe |
| Supabase-only persistence | ⚠️ Hybrid | `lib/supabase.ts` uses the Supabase client when env vars exist and falls back to a robust in-memory mock store otherwise — the kiosk must demo without network |

### Module map (contract-first)

```
lib/types.ts        ← single source of truth: InventoryItem, StudentRecord,
                      CheckoutLogRecord            (foundation agent owns this file)
lib/seed-data.ts    ← STUDENTS, INVENTORY_ITEMS, CHECKOUT_LOGS seed arrays
lib/supabase.ts     ← getInventory(), getStudents(), checkoutItem(...),
                      returnItem(...), emitStockEvent(), subscribeStockEvents()
components/ReturnAuditCard.tsx  ← side-by-side issue-vs-return photo card (Tab 3)
```

All page agents import **only** through the `@/lib/types`, `@/lib/seed-data`,
`@/lib/supabase` module paths. Interfaces are copied verbatim from
`BENCHMARK_SPEC.md` §2 and treated as immutable.

## 2. UI/UX Interaction Flows

### 2.1 Kiosk entry flow (`/scan`)

1. Live webcam feed fills the stage with a facial-landmark reticle overlay.
2. Mode toggle: **Face Recognition** ⇄ **School Barcode input**.
3. On face match (or barcode capture) the **Login Verification Modal** appears:
   enter Admission Barcode ID (`I-16/1109`) **or** the 6-digit PIN `123456`.
4. Success ⇒ redirect `/session?studentId=<studentId>`.
5. Instructor override: **Admin Lock** modal button ⇒ PIN `8888` ⇒ `/admin`.

Glassmorphism treatment: the modal is a `glass-card` floating above the dimmed video
stage with `glow-cyan` focus ring; verification errors shake with the spring easing
curve (see [`../design-scheme.md`](../design-scheme.md#5-animation--spring-parameters)).

### 2.2 Session workspace (`/session`) — 4 tabs

| Tab | Purpose | Mandatory interaction |
|---|---|---|
| 1 · Borrow Basket | search catalog, multi-component cart, qty +/− | **live camera batch photo before checkout log write** |
| 2 · Return Component | select active loan, return policy text | **mandatory return photo** |
| 3 · Loan & Return Photo Audit Ledger | `ReturnAuditCard.tsx` side-by-side dual-photo view | read-only evidence review |
| 4 · AI Component Specs | pinout viewer, voltages, handling notes; snapshot ⇒ `/api/recognize-component` | optional photo inspection |

Profile banner: avatar, class, admission no, verified-PIN badge, and
**[Update Facial Recognition Photos]** which opens the multi-angle enrollment modal
capturing exactly 3 angles — **Front, Left 30°, Right 30°** — stored into
`StudentRecord.facePhotos` with `faceRegisteredAt` stamped.

### 2.3 Command Center flow (`/manual-entry`)

Manual scan input + quick-select roster buttons (6 roster chips). Executable Command
Menu: **[Cmd 01] Issue (photo)** → **[Cmd 02] Return (photo)** → **[Cmd 03] View Loan
Audit Trail** → **[Cmd 04] Reassign Barcodes**. Every command reuses the same store
calls as the student path so the audit ledger stays unified.

### 2.4 Registration & printing flows

- `/register-barcode`: student selector → link SCH-/SPSK- barcodes → JsBarcode Code128
  canvas render + qrcode.react QR SVG → camera card capturing the 3-angle photo set.
- `/print-barcode`: ISO/IEC 7810 ID-1 card station, fixed aspect ratio 85.60 mm ×
  53.98 mm, containing Code128 barcode, QR, student photo, admission number.

### 2.5 Inventory & admin flows

- `/inventory`: stock metrics row; category filter chips (**Microcontroller, Sensor,
  Actuator, Power**) + search; datasheet modal with pinouts; persistent **Privacy
  Access Control Stream** notice stating checkout ledgers are restricted to `/session`
  and `/admin`.
- `/admin` (PIN `8888` gate): Master Issue/Return Photo Audit Stream; Reset & Re-Setup
  Facial Recognition; Catalog Inventory Controls (−1 / +1 / +5 restock, Emergency
  Reset, Clear Active Checkouts, Add New Component modal).

## 3. Security PIN Hierarchy

| Tier | PIN | Holder | Unlocks |
|---|---|---|---|
| Student | `123456` (`StudentRecord.authCode`) | Any Class IX A member after face/barcode identification | Login Verification Modal at `/scan`; verified-PIN badge on `/session` banner |
| Administrator | `8888` | STEM lab instructor | Admin Lock modal at `/scan`; full `/admin` portal; [Cmd 04] Reassign Barcodes confirmation |

Rules:
1. Face/barcode identifies *who*; the PIN *verifies* the claim (two-factor posture).
2. Admin tier strictly supersedes student tier; admin actions are still written to
   `CheckoutLogRecord.returnedByName` ("Verified By") so nothing bypasses the ledger.
3. PIN entry fields are `type="password"` with numeric keypad-friendly
   `inputMode="numeric"`; failed attempts animate shake and never reveal which factor
   was wrong.

## 4. Dual-Barcode Binding Logic

Each student carries two machine-readable identities that must stay bound:

```
schoolBarcode      = "SCH-"  + classTag + "-" + seq      e.g. SCH-IXA-1109
spaceSyncBarcode   = "SPSK-" + classTag + "-" + seq      e.g. SPSK-IXA-1109
                                        ▲
studentId (Admission No) = "I-16/" + seq                e.g. I-16/1109
```

Binding algorithm (executed at `/register-barcode` and [Cmd 04]):

1. Select student from roster (selector keyed on `StudentRecord.id`).
2. Scan/type candidate barcode; normalize uppercase, trim.
3. Validate prefix against expected pattern: `^SCH-[A-Z0-9]+-\d+$` or
   `^SPSK-[A-Z0-9]+-\d+$`.
4. Check suffix equals the last segment of the student's `studentId` (`1109`…`1114`);
   mismatch ⇒ reject with the offending pair shown.
5. Write `schoolBarcode` / `spaceSyncBarcode` onto the `StudentRecord`; emit a stock
   event so any open dashboards refresh.
6. Re-render proofs: JsBarcode **Code128** canvas for both barcodes +
   `qrCodeData` QR SVG (payload embeds admission no + SpaceSync code).

The Login Verification Modal accepts either barcode string or the raw Admission No
(`I-16/1109`) — all three resolve to the same `StudentRecord`.

## 5. AI Vision Inspection Flow

Endpoint: `POST /api/recognize-component` — deterministic heuristic matcher, no
external keys.

```
Kiosk camera frame ──canvas.toDataURL──▶ base64 JPEG ──POST──▶ route handler
                                                                    │
                                             1. strip data-URL prefix, size guard
                                             2. extract heuristic signals:
                                                • board silhouette/color cues
                                                • chip count & pin-header rows
                                                • client-supplied category hint (optional)
                                             3. score vs INVENTORY_ITEMS catalog
                                             4. pick arg-max item (confidence floor)
                                                                    │
Response JSON ◀──────────────────────────────────────────────────────┘
{ partName, operatingVoltage, pinouts[], handlingPrecautions[], troubleshooting[] }
```

Client consumption (Tab 4 · AI Component Specs): show recognized `partName` shimmer
badge, voltage line, pinout table (from `pinoutSummary`), precaution list, then a
troubleshooting accordion. A low-confidence result renders an "unrecognized — align
the board inside the reticle" state rather than guessing.

Failure modes handled: oversized payload (413-shaped error JSON), malformed base64
(400), empty catalog match (`partName: "Unrecognized component"`, generic safety
precautions returned so the kiosk never dead-ends).
