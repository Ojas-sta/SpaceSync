# SpaceSync Orchestrator Context

## Project Summary
SpaceSync is a STEM Lab Kiosk and Inventory Management Web Application using Next.js 14 App Router, TypeScript, Tailwind CSS, Supabase, and AI Multimodal Vision.

## Key Requirements & Acceptance Targets
- R1: `/app/scan/page.tsx` — live face & barcode scanner kiosk, Class 8A student recognition, PIN 8888 admin override modal.
- R2: `/app/api/recognize-component/route.ts` — multimodal snapshot analysis returning pinouts, operating voltage, handling notes.
- R3: `/app/inventory/page.tsx` — live stock table, metrics, categories, SSE synchronization (`/app/api/events/route.ts`), datasheet PDF viewing.
- R4: `/app/print-barcode/page.tsx` — Code 128 & QR code generation for student badges sized to ISO/IEC 7810 ID-1 PVC (85.60mm × 53.98mm).
- R5: Apple Design Scheme — Deep Space dark glassmorphism (`#0A0F1D`), spring physics, translucent blurs.

## Acceptance Criteria
- `npx tsc --noEmit` clean
- `npm run build` clean
- 5 seed items rendered in inventory
- Student ID backing rendered to exact 85.60mm × 53.98mm
- Admin PIN lock modal restricts access unless 8888 entered.
