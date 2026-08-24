# SpaceSync: Real-Time Inventory, Barcode Print Station & UI Aesthetics Audit

**Auditor:** Explorer 3 (Inventory Stream, Barcode Print Station & UI Aesthetics Auditor)  
**Date:** 2026-08-24  
**Integrity Mode:** Demo / Zero-Config Standalone  
**Status:** Audit Complete — Actionable Build Route Recommendation Provided  

---

## Executive Summary

This investigation covers a comprehensive audit of:
1. **Real-Time Inventory Management & Event Stream** (`app/inventory/page.tsx`, `app/api/events/route.ts`, `lib/seed-data.ts`, `lib/supabase.ts`)
2. **Student ID Barcode Print Station** (`app/print-barcode/page.tsx`, `app/globals.css`, `package.json`)
3. **Apple Design Scheme UI & Glassmorphism Aesthetics** (`design-scheme.md`, `app/globals.css`, `tailwind.config.js`)
4. **TypeScript & Next.js Production Build Validation** (`npx tsc --noEmit`, `npm run build`)

All visual styling, ISO/IEC 7810 ID-1 card dimensions, Code 128 / QR barcode generation, pinouts, datasheets, and mock store workflows are fully functional. One actionable route configuration was identified for `/api/events` to ensure clean Next.js serverless production builds.

---

## 1. Real-Time Hardware Inventory Audit (`/app/inventory/page.tsx` & `/app/api/events/route.ts`)

### 1.1 Metrics Dashboard Cards
The top metrics section calculates and displays four distinct status cards:
- **Total Inventory Card**:
  - Calculation: Sum of all items' `totalQty` (`inventoryList.reduce((acc, i) => acc + i.totalQty, 0)`).
  - Sub-metric: Count of unique SKUs (`inventoryList.length`).
  - Styling: Translucent glass panel with `Layers` icon in cyan badge.
- **Available Stock Card**:
  - Calculation: Sum of all items' `availableQty` (`inventoryList.reduce((acc, i) => acc + i.availableQty, 0)`).
  - Sub-metric: "Ready for checkout" status in emerald theme.
  - Icon: `CheckCircle2`.
- **Active Borrowed Card**:
  - Calculation: Difference between total stock and available stock (`totalItems - totalAvailable`).
  - Sub-metric: "In student labs" label in cyan theme.
  - Icon: `Clock`.
- **Overdue Returns Card**:
  - Calculation: Active checkouts past due date (`checkoutLogs.filter(c => c.actionType === 'CHECKOUT' && new Date(c.dueDate) < new Date()).length`).
  - Sub-metric: "Requires reminder" alert in amber theme.
  - Icon: `AlertCircle`.

### 1.2 Category Filtering & Search Subsystem
- **Real-Time Search**: Case-insensitive search matching component `name`, `sku`, or `locationBin`.
- **Category Filter Tabs**: Interactive category selector tabs for `ALL`, `MICROCONTROLLER`, `SENSOR`, and `ACTUATOR`. Active tab highlighted with cyan background and glow shadow (`bg-cyan-500 text-space-950 shadow-glow`).

### 1.3 Pre-Populated Seed Hardware Items (5 Required Components)
All 5 required STEM components are seeded in `lib/seed-data.ts` (`INITIAL_INVENTORY_SEED`) with complete metadata:
1. **ESP32 NodeMCU Development Board** (`inv-esp32-001` / `MCU-ESP32-DEV`):
   - Category: `Microcontroller` | Total / Available: 15 / 12 | Storage: `Bin A-01` | Voltage: `3.3V (5V USB)`
   - Pinout Summary: Dual-core Xtensa 32-bit LX6, 36 GPIOs, 12-bit ADC, Capacitive Touch, Wi-Fi & BLE.
   - Safety Notes: ESD sensitive; 3.3V max GPIO logic limit.
   - Datasheet URL: Official Espressif datasheet link.
2. **Arduino Uno R3 Microcontroller** (`inv-ard-uno-002` / `MCU-ARD-UNO-R3`):
   - Category: `Microcontroller` | Total / Available: 20 / 18 | Storage: `Bin A-02` | Voltage: `5V (7-12V Vin)`
   - Pinout Summary: ATmega328P, 14 Digital IO (6 PWM), 6 Analog Inputs, 16 MHz Crystal Oscillator.
   - Safety Notes: Sturdy 5V board; DC power jack max 12V DC.
   - Datasheet URL: Official Arduino docs datasheet link.
3. **MPU6050 6-Axis Gyroscope & Accelerometer** (`inv-mpu6050-003` / `SEN-IMU-6050`):
   - Category: `Sensor` | Total / Available: 12 / 9 | Storage: `Bin B-04` | Voltage: `3.3V - 5V (Onboard Regulator)`
   - Pinout Summary: I2C Interface (Address 0x68/0x69), 3-axis Gyro + 3-axis Accelerometer.
   - Safety Notes: Connect VCC to 3.3V or 5V; avoid mechanical drops during calibration.
   - Datasheet URL: Official TDK InvenSense datasheet link.
4. **SG90 Micro Servo Motor 9g** (`inv-sg90-004` / `ACT-SER-SG90`):
   - Category: `Actuator` | Total / Available: 30 / 24 | Storage: `Bin C-01` | Voltage: `4.8V - 6.0V`
   - Pinout Summary: Orange = PWM Control Signal, Red = VCC (5V), Brown = Ground (GND); 180° rotation.
   - Safety Notes: Do not force rotation manually unpowered to prevent nylon gear stripping.
   - Datasheet URL: Official SG90 engineering datasheet link.
5. **HC-SR04 Ultrasonic Distance Sensor** (`inv-hcsr04-005` / `SEN-ULT-HCSR04`):
   - Category: `Sensor` | Total / Available: 25 / 20 | Storage: `Bin B-02` | Voltage: `5V DC`
   - Pinout Summary: VCC = 5V, Trig = Trigger Input, Echo = Echo Output, GND = Ground.
   - Safety Notes: Effective range 2cm–400cm; clear line of sight; 5V TTL pulse.
   - Datasheet URL: SparkFun HC-SR04 datasheet link.

### 1.4 Component Details Modal & Checkout/Return Stream
- **Pinout & Datasheet Modal**: Modal displays high-resolution component image, SKU, operating voltage, complete pinout summary in monospace container, and safety warnings in highlighted amber container. Direct external link opens official PDF datasheet.
- **Active Checkout Stream**: Displays checkout events with student name, due date, status indicator, and dynamic overdue detection (`new Date(log.dueDate) < new Date()`). Interactive "Return Item" button calls `mockStore.processReturn(checkoutId)` which atomically increments stock and marks log as `RETURN`.
- **Add Component Modal**: Form allows creating new items with custom SKU, category, quantity, voltage, and storage bin.

### 1.5 Server-Sent Events (SSE) Synchronization (`/app/api/events/route.ts`)
- Stream sends initial `CONNECTED` event and periodic 15s `HEARTBEAT` pulses.
- `app/inventory/page.tsx` subscribes via `new EventSource('/api/events')` to auto-refresh state.
- **Build Optimization Finding**: Next.js App Router attempts static pre-rendering for GET route handlers by default. Because an SSE handler opens an ongoing stream with `setInterval`, Next.js static generation worker times out after 60s. Adding `export const dynamic = 'force-dynamic';` in `app/api/events/route.ts` designates the route as a dynamic server-rendered stream and resolves the build timeout.

---

## 2. Student ID Barcode Print Station Audit (`/app/print-barcode/page.tsx`)

### 2.1 ISO/IEC 7810 ID-1 PVC Card Backing Dimensions
- Standard CR80 / ISO/IEC 7810 ID-1 dimensions: **85.60 mm × 53.98 mm** (3.370 in × 2.125 in).
- **On-Screen Canvas**: Uses `aspectRatio: '85.6 / 53.98'`, `maxWidth: '460px'`, and explicit badge text `85.60 mm × 53.98 mm (3.375" × 2.125")`.
- **High-DPI Print Output (`@media print` in `app/globals.css`)**:
  ```css
  @media print {
    body * { visibility: hidden; }
    #printable-id-card, #printable-id-card * { visibility: visible; }
    #printable-id-card {
      position: absolute;
      left: 0;
      top: 0;
      width: 85.6mm !important;
      height: 53.98mm !important;
      margin: 0 !important;
      padding: 0 !important;
      box-shadow: none !important;
      border: none !important;
    }
    @page {
      size: 85.6mm 53.98mm landscape;
      margin: 0;
    }
  }
  ```

### 2.2 Barcode & QR Code Rendering
- **Code 128 Linear Barcode (`jsbarcode`)**:
  - Dynamically generated with `JsBarcode(barcodeRef.current, selectedStudent.qrCodeData, {...})`.
  - Configured with `format: 'CODE128'`, `width: 1.8`, `height: 48`, `displayValue: true`, `font: 'monospace'`, `fontSize: 11`, `margin: 6`.
- **2D QR Code (`qrcode.react` / `QRCodeSVG`)**:
  - Rendered via `<QRCodeSVG value={selectedStudent.qrCodeData} size={54} level="H" includeMargin={false} />` with Level H (30% error correction).
- **Format Toggle**: Supports `Dual Mode`, `Code 128`, and `QR Matrix`.

### 2.3 Themes & Roster
- **Themes**: `Deep Space Dark` (space gradient background with white barcode on `#111827`) and `Studio Light PVC` (clean light background with dark barcode on `#FFFFFF` for standard thermal/dye-sublimation PVC ID card printers).
- **Roster**: Live switcher for Class 8A students (`STU-8A-001` through `STU-8A-004`).

---

## 3. Apple Design Scheme UI & Aesthetics Audit (`design-scheme.md`)

| Design Scheme Principle | Project Implementation | File / Rule | Status |
|-------------------------|------------------------|-------------|--------|
| **Deep Space Palette (`#0A0F1D`)** | Defined as `--bg-deep-space: #0A0F1D` and Tailwind `space-900` (`#0A0F1D`), `space-950` (`#060913`). | `app/globals.css:7`, `tailwind.config.js:14-16` | Compliant |
| **Glassmorphism & Translucency** | `.glass-panel` with `backdrop-filter: blur(20px) saturate(180%)` and 1px bright border `rgba(255, 255, 255, 0.12)`. | `app/globals.css:22-27` | Compliant |
| **Card Elevate & Hover Feedback** | `.glass-card` with `backdrop-filter: blur(16px)`, hover border color `rgba(6, 182, 212, 0.4)` and box shadow `0 8px 30px rgba(6, 182, 212, 0.12)`. | `app/globals.css:29-40` | Compliant |
| **Spring Physics & Active Press** | Buttons scale to `scale(0.97)` on `:active` with 100ms ease-out; card transforms use cubic-bezier `(0.16, 1, 0.3, 1)`. | `app/globals.css:50-63` | Compliant |
| **Typography & Tracking** | System UI stack `-apple-system, BlinkMacSystemFont`, negative letter tracking `-0.01em` body, `-0.02em` display. | `app/globals.css:6,18`, `tailwind.config.js:33` | Compliant |
| **Vibrancy & High-Contrast Accents** | Neon cyan (`#22d3ee`, `#06b6d4`), violet (`#a78bfa`, `#8b5cf6`), and emerald status badges with semi-transparent tinted backgrounds and defined border rings. | `tailwind.config.js:21-30`, `app/globals.css:43-46` | Compliant |
| **Responsive Layout Grid** | Responsive grids with 1-col mobile, 2-col tablet, 4-col/12-col desktop layout breakpoints. | `app/inventory/page.tsx:150`, `app/print-barcode/page.tsx:84` | Compliant |

---

## 4. Build & Type Safety Verification

- **TypeScript Type Check**: `npx tsc --noEmit` passed with 0 errors.
- **Next.js Production Build**:
  - Found static generation timeout on `/api/events` due to missing `force-dynamic` route configuration.
  - Proposed patch: `.agents/explorer_inv_print/events_dynamic.patch` adding `export const dynamic = 'force-dynamic';` in `app/api/events/route.ts`.

---
