# BENCHMARK SPEC — SpaceSync (verbatim requirements)

You are an elite Full-Stack Principal Engineer, AI Systems Architect, and UI/UX Designer.
Your task is to build and document the entire production-ready **"SpaceSync"** Autonomous
STEM Lab Kiosk, Inventory Management System, Multimodal AI Vision Inspector, and Milestone
Documentation Suite inside THIS directory (`tests/SpaceSync/`).

---

## 0. Workspace rules (SWARM EXECUTION CONTRACT)

- All work happens in `tests/SpaceSync/` of this repo. Do NOT touch files outside it.
- The scaffold (package.json, tsconfig, tailwind/postcss/next configs) already exists.
  DO NOT modify package.json or config files unless a type error forces you to; if you
  must, note it in shared context.
- **Do NOT run `npm install`, `npm run build`, or `npx tsc`** — the final INTEGRATOR
  agent is the only one who installs/builds. Write TypeScript that compiles under
  `strict: true`. Prefer writing code over verifying builds.
- Interfaces contract-first: the shared/context.md MUST contain exact TypeScript
  interfaces and export signatures agreed by everyone before page agents start.

## 1. Milestone Documentation Framework & Artifacts

Generate and save complete technical design & onboarding documentation:

- `docs/Milestone1_Concept.md`: Problem statement, target user personas (Class IX A
  students, STEM lab instructors), system boundaries, hardware component constraints,
  kiosk operational requirements.
- `docs/Milestone2_Ideas.md`: Architectural design scheme, UI/UX interaction flows,
  security PIN hierarchy (Student PIN 123456, Admin PIN 8888), dual-barcode binding
  logic, AI vision inspection flow.
- `docs/Milestone3_Architecture.md`: Next.js 14 App Router layout, database schema
  definition (TypeScript interfaces), Supabase store methods, camera media stream
  handling, Server-Sent Events (SSE) pipeline, batch checkout algorithms.
- `docs/Milestone4_Onboarding.md`: Complete user onboarding guide, deployment manual,
  hardware component pinout cheatsheet, administrator troubleshooting procedures,
  API specifications.
- `design-scheme.md` (at tests/SpaceSync/ root): Apple Pitch Black Glassmorphism Design
  Token System, color palettes, backdrop filter blur rules, border glows, typography,
  spring animation parameters.
- `Milestones_Log.md`: Chronological milestone log tracking P0-P5 feature completions,
  syntax verification results, test pass rates, and build metrics.

## 2. Technology Stack & Data Schemas

Framework: Next.js 14 (App Router, TypeScript, Tailwind CSS, Lucide Icons, Framer
Motion, JSBarcode, qrcode.react).

Data Layer (`lib/seed-data.ts` & `lib/supabase.ts`): Supabase Client with a robust
in-memory mock store fallback.

Type schemas (exact fields):

```ts
interface InventoryItem {
  id: string; sku: string; name: string; category: string;
  totalQty: number; availableQty: number; locationBin: string;
  operatingVoltage: string; pinoutSummary: string; handlingNotes: string;
  datasheetUrl: string; imageUrl: string;
}
interface StudentRecord {
  id: string; studentId: string;        // Admission No e.g. I-16/1109
  fullName: string; className: string;  // "Class IX A"
  avatarUrl: string; schoolBarcode: string;   // SCH-IXA-1109
  spaceSyncBarcode: string;                   // SPSK-IXA-1109
  qrCodeData: string; authCode: string;       // "123456"
  facePhotos: string[];                       // 3 angles
  faceRegisteredAt: string;
}
interface CheckoutLogRecord {
  id: string; studentId: string; studentName: string; // Issued By
  inventoryId: string; itemName: string;
  actionType: "CHECKOUT" | "RETURN";
  timestamp: string;                    // Issue Time
  returnTimestamp: string | null;       // Return Time
  returnedByName: string | null;        // Returned By / Verified By
  dueDate: string; conditionStatus: string;
  snapshotUrl: string | null;           // Issue Photo (data URL)
  componentPhoto: string | null;
  returnPhoto: string | null;           // Return Photo
}
```

Seed data — Class IX A roster (EXACT names/admission numbers):
ADYANSH SHARMA (I-16/1109), AKSHAJ MADIYAL (I-16/1110), AKSHAJ MAHESHWARI (I-16/1111),
APOORV MADHONIA (I-16/1112), KAUSTAV CHOUDHARY (I-16/1113), OJAS SINGH (I-16/1114).

STEM hardware inventory seed:
ESP32 NodeMCU Development Board (Microcontroller, 3.3V); Arduino Uno R3 Microcontroller
(Microcontroller, 5V); MPU6050 6-Axis Gyroscope & Accelerometer (Sensor, 3.3V-5V);
SG90 Micro Servo Motor 9g (Actuator, 4.8V-6.0V); HC-SR04 Ultrasonic Distance Sensor
(Sensor, 5V DC). Include realistic pinoutSummary/handlingNotes/datasheetUrl/locationBin.

## 3. Aesthetics — app/globals.css

Pitch Black OLED Apple Design System:
- Background #000000 with subtle radial cyan/violet ambient halos rgba(6,182,212,0.08).
- Glassmorphism: backdrop-filter blur(32px) saturate(200%); specular top border
  highlight inset 0 1px 0 rgba(255,255,255,0.12); translucent borders
  rgba(255,255,255,0.09).
- Animations: spring cubic-bezier(0.16, 1, 0.3, 1); hover sweep light shimmers;
  animated gradient shimmer badges; cyan/emerald glowing shadows.

## 4. Every Page Route

1. `/` Landing: hero with Class IX A STEM Robotics Portal metrics (Total Items, Stock
   Available, Active Loans, Class Roster); access cards to /scan, /manual-entry,
   /register-barcode, /inventory; roster preview cards.
2. `/scan` Live Face Scanner Kiosk: client webcam feed + facial landmark reticle
   overlay; dual mode toggle Face Recognition vs School Barcode input; on match show
   Login Verification Modal accepting Admission Barcode ID (I-16/1109) OR 6-digit PIN
   (123456); redirect to /session?studentId=...; Admin Lock modal button (PIN 8888).
3. `/session` Student workspace: profile banner (avatar, class, admission no, verified
   PIN badge, [Update Facial Recognition Photos] button); 4 tabs:
   Tab1 Borrow Basket (search catalog, multi-component cart, qty +/-, mandatory live
   camera batch photo before checkout log);
   Tab2 Return Component (select active loan, return policy, mandatory return photo);
   Tab3 Loan & Return Photo Audit Ledger (side-by-side dual-photo ReturnAuditCard.tsx
   showing issue photo + timestamp + Issued By vs return photo + Verified By);
   Tab4 AI Component Specs (pinout viewer, voltages, handling notes).
   Multi-angle enrollment modal: capture 3 angles (Front, Left 30°, Right 30°).
4. `/manual-entry` Command Center: manual scan input + quick-select roster buttons;
   Executable Command Menu [Cmd 01] Issue (photo), [Cmd 02] Return (photo),
   [Cmd 03] View Loan Audit Trail, [Cmd 04] Reassign Barcodes.
5. `/register-barcode` Dual Barcode Registration: student selector; link SCH-/SPSK-
   barcodes; JsBarcode Code128 canvas + QR SVG render; camera card for 3-angle photos.
6. `/inventory` Real-Time Dashboard: stock metrics; category filters (Microcontroller,
   Sensor, Actuator, Power) + search; datasheet modal w/ pinouts; Privacy Access
   Control Stream notice (checkout ledgers restricted to /session and /admin).
7. `/print-barcode` ISO/IEC 7810 ID-1 card print station (85.60mm × 53.98mm ratio):
   Code128 barcodes, QR, photo, admission number.
8. `/admin` Teacher portal gated by PIN 8888; tabs: Master Issue/Return Photo Audit
   Stream; Reset & Re-Setup Facial Recognition; Catalog Inventory Controls (-1,+1,+5
   restock, Emergency Reset, Clear Active Checkouts, Add New Component modal).

## 5. API Routes & Real-Time Sync

- `POST /api/recognize-component`: accepts base64 snapshot; returns structured JSON
  {partName, operatingVoltage, pinouts[], handlingPrecautions[], troubleshooting[]}.
  Deterministic heuristic matcher against seed catalog (no external API keys).
- `GET /api/events`: SSE route broadcasting inventory stock changes.

## 6. Verification protocol (INTEGRATOR ONLY)

`npx tsc --noEmit` → 0 errors. `npm run build` → all routes compile:
/, /scan, /session, /manual-entry, /register-barcode, /inventory, /print-barcode,
/admin, /api/events, /api/recognize-component. Then `npx next start -p 3005` and
confirm http://localhost:3005 responds. Update Milestones_Log.md with REAL results.
