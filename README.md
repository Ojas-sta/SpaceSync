# SpaceSync — AI-Powered STEM Lab Inventory & Student Check-Out Station

SpaceSync is a production-ready Web Application designed for STEM robotics labs and school makerspaces. It automates hardware check-outs, student attendance logging, AI multimodal component identification, pinout guides, real-time inventory tracking, and student ID card barcode generation.

---

## Key Features

1. **Student Identification & Logging (`/scan`)**:
   - Live camera face recognition check-in for Class 8A students.
   - Instant barcode scan fallback using student ID card QR/Code 128 codes.
   - Shared Kiosk Admin PIN lock modal (`8888`) for security.

2. **Multimodal AI Vision Component Checkout (`/api/recognize-component`)**:
   - Live snapshot image capture of borrowed hardware components.
   - Integrates OpenRouter / Google Gemini Vision API to analyze part numbers, pinouts, operating voltage limits, and safety instructions.

3. **Real-Time Lab Inventory Dashboard (`/inventory`)**:
   - Live inventory table showing total stock, available units, active checkouts, low-stock alerts, and overdue returns.
   - Category filtering (Microcontrollers, Sensors, Actuators, Power) and real-time Server-Sent Events (SSE) stream.

4. **Student ID Card Barcode Print Station (`/print-barcode`)**:
   - Generates scannable Code 128 and QR code badge backings.
   - Formatted precisely to ISO/IEC 7810 ID-1 standard PVC card backing dimensions (**85.60mm × 53.98mm**).

---

## Technology Stack

- **Framework**: Next.js 14 (App Router, React 18, TypeScript 5)
- **Styling**: Tailwind CSS + Apple Design Scheme (`design-scheme.md`) Dark Glassmorphism (`#0A0F1D`)
- **Database**: Supabase PostgreSQL + Hybrid local demo fallback store
- **AI & Vision**: Multimodal Vision API (OpenRouter / Google Gemini Studio)
- **Barcode & Print Engine**: `jsbarcode`, `qrcode.react`, and CSS print media queries
- **Hosting**: Vercel Serverless & Edge Functions

---

## Pre-Populated Seed Data

1. **ESP32 NodeMCU Development Board** (MCU-ESP32-DEV | 3.3V | Qty: 15)
2. **Arduino Uno R3 Microcontroller** (MCU-ARD-UNO-R3 | 5V | Qty: 20)
3. **MPU6050 6-Axis Gyroscope & Accelerometer** (SEN-IMU-6050 | 3.3V-5V | Qty: 12)
4. **SG90 Micro Servo Motor 9g** (ACT-SER-SG90 | 4.8V-6V | Qty: 30)
5. **HC-SR04 Ultrasonic Distance Sensor** (SEN-ULT-HCSR04 | 5V | Qty: 25)

---

## Step-by-Step Repository Setup & Vercel Deployment

```bash
# 1. Clone repository
git clone https://github.com/your-org/SpaceSync.git
cd SpaceSync

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.local.example .env.local

# 4. Run local development server
npm run dev
# Open http://localhost:3000

# 5. Vercel CLI Deployment
npx vercel --prod
```
