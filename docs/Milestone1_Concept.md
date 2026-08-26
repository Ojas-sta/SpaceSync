# Milestone 1 — Concept: SpaceSync Autonomous STEM Lab Kiosk

> Project: **SpaceSync** — Autonomous STEM Lab Kiosk, Inventory Management System & Multimodal AI Vision Inspector
> Scope of this document: problem statement, target user personas, system boundaries, hardware component constraints, kiosk operational requirements.
> Related artifacts: [`docs/Milestone2_Ideas.md`](./Milestone2_Ideas.md), [`docs/Milestone3_Architecture.md`](./Milestone3_Architecture.md), [`docs/Milestone4_Onboarding.md`](./Milestone4_Onboarding.md), [`../design-scheme.md`](../design-scheme.md)

---

## 1. Problem Statement

The Class IX A STEM Robotics Lab issues physical electronics components (microcontrollers,
sensors, actuators) to students every session. The current process is fully manual:

| Pain point | Consequence |
|---|---|
| Paper loan registers | Loans are untracked; parts go missing with no owner of record |
| No photo evidence at issue/return | Disputes about damaged/missing units cannot be resolved |
| Barcode stickers applied ad-hoc | Students carry inconsistent IDs; no binding between school ID and lab ID |
| Static inventory sheets | Stock counts drift from reality; instructors discover shortages mid-class |
| No component guidance | Beginners wire ESP32/MPU6050 boards incorrectly and damage them |

**SpaceSync** replaces this with a single kiosk web application that:

1. **Authenticates students** at a kiosk using face recognition backed by a mandatory
   second factor — either the **Admission Barcode ID** (e.g. `I-16/1109`) or the
   6-digit student PIN (`123456`) — the *dual-barcode binding* model (see
   [Milestone 2](./Milestone2_Ideas.md#3-dual-barcode-binding-logic)).
2. **Tracks every borrow/return** with a **mandatory live camera photograph** stored on
   the checkout ledger record (`CheckoutLogRecord.snapshotUrl` at issue,
   `returnPhoto` at return) — a complete photo audit trail.
3. **Publishes real-time stock** to all connected dashboards over Server-Sent Events
   (`GET /api/events`), so `/inventory` never shows stale counts.
4. **Inspects unknown components visually**: `POST /api/recognize-component` accepts a
   base64 snapshot and returns part name, operating voltage, pinouts, handling
   precautions and troubleshooting steps via a deterministic heuristic matcher against
   the seed catalog — no external API keys required.
5. **Prints ISO/IEC 7810 ID-1 cards** (85.60 mm × 53.98 mm) carrying Code128 barcodes,
   QR codes, the student photo and admission number at `/print-barcode`.

## 2. Target User Personas

### Persona A — The Student (Class IX A)

- **Roster (seed data in `lib/seed-data.ts`, array `STUDENTS`):**

| Full name | Admission No (`studentId`) | School barcode (`schoolBarcode`) | SpaceSync barcode (`spaceSyncBarcode`) |
|---|---|---|---|
| ADYANSH SHARMA | I-16/1109 | SCH-IXA-1109 | SPSK-IXA-1109 |
| AKSHAJ MADIYAL | I-16/1110 | SCH-IXA-1110 | SPSK-IXA-1110 |
| AKSHAJ MAHESHWARI | I-16/1111 | SCH-IXA-1111 | SPSK-IXA-1111 |
| APOORV MADHONIA | I-16/1112 | SCH-IXA-1112 | SPSK-IXA-1112 |
| KAUSTAV CHOUDHARY | I-16/1113 | SCH-IXA-1113 | SPSK-IXA-1113 |
| OJAS SINGH | I-16/1114 | SCH-IXA-1114 | SPSK-IXA-1114 |

- **Class:** `"Class IX A"` (field `className` on every `StudentRecord`).
- **Auth factors:** face photos (3 angles: Front, Left 30°, Right 30° — captured at
  enrollment), shared class PIN `123456` (`authCode`), personal Admission Barcode ID.
- **Goals:** check out up to a full basket of components in one batch transaction;
  return them and see both photographs side-by-side in the audit ledger
  (`ReturnAuditCard.tsx`, Tab 3 of `/session`); look up pinouts before wiring.
- **Pain points addressed:** queueing at the instructor's desk, forgetting what was
  borrowed, wiring a sensor at the wrong voltage.

### Persona B — The STEM Lab Instructor (Administrator)

- **Auth factor:** Admin PIN `8888` — unlocks the Admin Lock modal at `/scan` and gates
  the entire `/admin` portal.
- **Goals:** run manual issue/return commands from `/manual-entry`
  ([Cmd 01] Issue, [Cmd 02] Return, [Cmd 03] View Loan Audit Trail,
  [Cmd 04] Reassign Barcodes); restock catalog items (−1 / +1 / +5); perform an
  Emergency Reset; clear active checkouts; add new components; reset facial
  recognition enrollment for a student.
- **Needs:** a tamper-evident photo audit stream (Master Issue/Return Photo Audit
  Stream tab), and restricted ledger privacy — checkout ledgers are only visible on
  `/session` and `/admin` (Privacy Access Control Stream notice on `/inventory`).

## 3. System Boundaries

```
┌─────────────────────────────── SpaceSync Kiosk (Next.js 14 App Router) ──────────────────────────────┐
│                                                                                                      │
│  Pages (app/)                Client capabilities                 API layer (app/api/)                │
│  ┌──────────────────┐        ┌──────────────────────────┐       ┌────────────────────────────┐      │
│  │ / (landing)      │        │ getUserMedia webcam feed │       │ GET  /api/events (SSE)     │      │
│  │ /scan            │──────▶ │ canvas frame capture →   │──────▶│ POST /api/recognize-       │      │
│  │ /session         │        │ base64 JPEG data URLs    │       │      component             │      │
│  │ /manual-entry    │        │ JsBarcode Code128 canvas │       └─────────────┬──────────────┘      │
│  │ /register-barcode│        │ qrcode.react QR SVG      │                     │                     │
│  │ /inventory       │        └──────────────────────────┘               ┌───────▼───────────────┐     │
│  │ /print-barcode   │        ┌──────────────────────────┐               │ lib/supabase.ts store │     │
│  │ /admin           │──────▶ │ EventSource('/api/events')◀──────────────│ (Supabase client w/   │     │
│  └──────────────────┘        └──────────────────────────┘   stock events │  in-memory fallback)  │     │
│                                                                          └───────┬───────────────┘     │
│  Design system: app/globals.css — Apple Pitch Black Glassmorphism                │                     │
└──────────────────────────────────────────────────────────────────────────────────┼─────────────────────┘
                                                                                   ▼
                                                              ┌────────────────────────────┐
                                                              │ Optional Supabase project  │
                                                              │ (env: NEXT_PUBLIC_SUPABASE │
                                                              │  _URL / _ANON_KEY). When   │
                                                              │ absent, the mock store is  │
                                                              │ authoritative.             │
                                                              └────────────────────────────┘
```

**Inside the boundary (in scope):**
- All page routes `/`, `/scan`, `/session`, `/manual-entry`, `/register-barcode`,
  `/inventory`, `/print-barcode`, `/admin`.
- API routes `GET /api/events` (SSE broadcast of inventory stock changes) and
  `POST /api/recognize-component` (deterministic vision matcher).
- Data layer modules `lib/types.ts`, `lib/seed-data.ts`, `lib/supabase.ts`.
- Shared UI contracts: `components/ReturnAuditCard.tsx`, design tokens in
  `app/globals.css`.

**Outside the boundary (out of scope):**
- Real biometric embedding models — face "matching" is a deterministic seeded-roster
  simulation driven by the kiosk flow; security is enforced by the second factor.
- External paid vision APIs — the inspector must run with zero API keys.
- Printing hardware drivers — `/print-barcode` produces print-ready DOM/CSS; physical
  card printing uses the browser's native print dialog.
- Payment, grading, or any academic-record integration.

## 4. Hardware Component Constraints

Seed catalog (array `INVENTORY_ITEMS` in `lib/seed-data.ts`; schema `InventoryItem` in
`lib/types.ts`). Voltage and pinout facts below are enforced in `pinoutSummary` /
`operatingVoltage` fields and surfaced again in Tab 4 (AI Component Specs) and the
`/api/recognize-component` response payload.

| Component | Category | Supply voltage | Critical constraint |
|---|---|---|---|
| ESP32 NodeMCU Development Board | Microcontroller | 3.3 V | GPIO is **not 5 V tolerant**; power via micro-USB 5 V → onboard LDO; strapping pins GPIO0/GPIO2 must be HIGH at boot |
| Arduino Uno R3 Microcontroller | Microcontroller | 5 V | 5 V logic — never connect directly to ESP32 GPIO without level shifting; VIN accepts 7–12 V |
| MPU6050 6-Axis Gyroscope & Accelerometer | Sensor | 3.3 V–5 V (onboard regulator) | I²C addresses `0x68`/`0x69`; use 3.3 V logic when sharing the bus with ESP32; SDA/SCL need pull-ups |
| SG90 Micro Servo Motor 9g | Actuator | 4.8 V–6.0 V | Stall current ≈ 650 mA — never power from an MCU 5 V rail; PWM period 20 ms, pulse 1–2 ms; do not force rotation by hand |
| HC-SR04 Ultrasonic Distance Sensor | Sensor | 5 V DC | ECHO outputs 5 V — divide to ≤ 3.3 V for ESP32; ≥ 60 ms measurement cycle to avoid echo aliasing |

Handling rules encoded in `handlingNotes`: ESD-safe storage in assigned
`locationBin`s (e.g. `BIN-A1`…`BIN-C2`), anti-static wrist strap for MPU6050, servo
horn removal with the supplied plastic tool only, datasheet links carried in
`datasheetUrl` per item.

## 5. Kiosk Operational Requirements

1. **Availability** — kiosk runs headless full-screen (browser kiosk mode) against
   `npx next start -p 3005`; every route renders client-side where camera access or
   live stock is needed (`'use client'` directives per Milestone 3).
2. **Camera-first interactions** — `/scan` (face scanner), `/session` Tab 1 (mandatory
   batch checkout photo), Tab 2 (mandatory return photo), Tab 4 + enrollment modal
   (3-angle capture: Front, Left 30°, Right 30°), `/manual-entry` [Cmd 01]/[Cmd 02],
   `/register-barcode` photo card. Checkout and return are **blocked** until a live
   frame is captured — there is no skip path.
3. **Authentication ladder** — face match ⇒ Login Verification Modal ⇒ Admission
   Barcode ID **or** PIN `123456` ⇒ redirect `/session?studentId=<studentId>`;
   instructor override via Admin Lock modal with PIN `8888`.
4. **Real-time consistency** — every mutation (`checkoutItem`, `returnItem`, restock)
   calls `emitStockEvent()` so SSE subscribers on `/inventory` update within one tick;
   reconnect with exponential backoff is handled by the shared `subscribeStockEvents()`
   helper.
5. **Auditability** — every state change appends a `CheckoutLogRecord` (seed array
   `CHECKOUT_LOGS`) carrying `snapshotUrl`, `returnedByName`, `conditionStatus` and
   timestamps; ledgers are readable only from `/session` and `/admin`.
6. **Accessibility & environment** — pitch-black OLED theme reduces lab glare
   (see [`../design-scheme.md`](../design-scheme.md)); minimum touch target 44 px;
   kiosk tolerates webcam denial by offering the `/manual-entry` fallback for staff.
