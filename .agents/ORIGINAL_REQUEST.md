# Original User Request

## 2026-08-24T16:11:01Z

/goal

Build and refine SpaceSync, a production-ready STEM Lab Kiosk and Inventory Management Web Application using Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase, AI Multimodal Vision API, and the Apple Design Scheme fluid motion specification.

Working directory: /Users/roopalisingh/SpaceSync
Integrity mode: demo

## Requirements

### R1. Live Face & Barcode Student Scanner Kiosk (/app/scan/page.tsx)
Implement a real-time webcam scanner interface that performs client-side face recognition check-in for Class 8A students, provides immediate QR and Code 128 barcode scan fallbacks, and features a shared Kiosk Admin PIN lock modal (8888) for administrative overrides.

### R2. Multimodal AI Vision Component Snapshot Analysis (/app/api/recognize-component/route.ts)
Provide a multimodal vision API endpoint that processes captured component base64 snapshot images and returns structured JSON specs containing part names, operating voltage limits, pinouts, handling instructions, and troubleshooting guides for ESP32, Arduino Uno, MPU6050, SG90, and HC-SR04 hardware.

### R3. Real-Time Hardware Inventory & Checkout Stream (/app/inventory/page.tsx)
Build an interactive inventory dashboard displaying total stock metrics, available units, active checkouts, low-stock warnings, category filtering (Microcontrollers, Sensors, Actuators, Power), datasheet PDF viewing, and real-time Server-Sent Events (SSE) synchronization.

### R4. Student ID Barcode Print Station (/app/print-barcode/page.tsx)
Implement a student ID card barcode generator and print module that renders scannable Code 128 linear barcodes and QR code badges sized to standard ISO/IEC 7810 ID-1 PVC card backing dimensions (85.60mm × 53.98mm).

### R5. Apple Design Scheme Fluid UI & Aesthetics (design-scheme.md)
Adhere to the Apple Design Scheme (design-scheme.md) using Deep Space glassmorphism (#0A0F1D), spring physics (damping 1.0, response 0.3-0.4), 1:1 direct pointer tracking, translucent backdrop blurs, and responsive feedback.

## Acceptance Criteria

### System Verification & Code Quality
- [ ] TypeScript type checks (npx tsc --noEmit) run cleanly with zero compiler errors.
- [ ] Production build (npm run build) compiles cleanly with serverless API route optimization.
- [ ] All 5 pre-populated hardware seed items (ESP32, Arduino Uno, MPU6050, SG90 Servo, HC-SR04 Ultrasonic) render correctly in the inventory table.
- [ ] Student ID card barcode backing preview renders with exact 85.60mm × 53.98mm canvas dimensions.
- [ ] Kiosk Admin PIN lock modal restricts administrative actions unless PIN 8888 is validated.
