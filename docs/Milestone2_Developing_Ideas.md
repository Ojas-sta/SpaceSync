# Milestone 2: Developing Ideas — Technical Report for SpaceSync

**Project Name:** SpaceSync — AI-Powered STEM Hardware Inventory & Autonomous Student Check-Out System  
**Document Version:** 1.0.0  
**Date:** August 24, 2026  
**Repository:** [SpaceSync Workspace](file:///Users/roopalisingh/SpaceSync)  
**Status:** Milestone 2 Final Deliverable  

---

## Part 1: Design Specifications & Influence Lenses

To ensure SpaceSync operates effectively within an educational robotics and STEM lab environment, we established 6 explicit, testable design specifications across four critical influence lenses: **Safety, Privacy, Technology, and Cost**.

| # | Specification Title | Influence Lens | Target Metric / Rule | Testable Verification Method |
|---|---------------------|----------------|----------------------|------------------------------|
| **SPEC-01** | **Safety & Voltage Handling Warning** | Safety | AI Vision component recognition must output voltage limits, pinouts, and ESD/handling warnings in `< 1.5s` upon photo capture. | Automated synthetic vision query test verifying `safety_instructions` and `pinout_guide` fields are non-empty for ESP32, Arduino Uno, MPU6050, SG90, and Ultrasonic sensors. |
| **SPEC-02** | **Student Privacy & Face Template Security** | Privacy | Face recognition features must store zero raw images or PII; facial landmark embeddings must be localized with immediate client fallback to standard QR/Barcode scan. | Inspect Supabase database schema and browser storage to verify facial descriptors are strictly non-recoverable vector hashes or local-only descriptors without raw photo storage. |
| **SPEC-03** | **Real-Time Latency & Low Bandwidth Execution** | Technology | Page initial load LCP `< 1.2s`, barcode lookup execution `< 300ms`, AI vision processing total roundtrip `< 2.5s`. | Run Chrome Lighthouse CWV audit and network trace benchmarks during student check-in/out workflows. |
| **SPEC-04** | **Zero-Cost Edge Infrastructure** | Cost | The entire application stack (Next.js App Router, Vercel Serverless, Supabase Postgres/Storage) must remain within $0/mo free tier limits for up to 500 active lab inventory items. | Measure database storage footprint (`< 500MB`), Vercel edge invocation count, and image storage optimization. |
| **SPEC-05** | **Physical Card Formatting Precision** | Technology / UX | ID card print station barcodes must render to exact standard ISO/IEC 7810 ID-1 PVC card backing dimensions: **85.60mm × 53.98mm** (CR80 spec). | Print preview pixel-to-millimeter ratio verification at 300 DPI (`1011px × 638px`). |
| **SPEC-06** | **Role-Based Access Security & Kiosk Guard** | Safety / Admin | Administrative functions (stock adjustment, component registration, print station, deletion) must require Admin PIN / RBAC authentication. | Automated integration test asserting unauthorized standard student sessions receive 403 Forbidden on administrative endpoints. |

---

## Part 2 & 3: Explore and Choose Ideas

### 1. Workflow Concepts Exploration

We evaluated 3 distinct system architectural concepts for managing STEM lab component check-outs and returns:

#### Concept A: Dedicated Lab Kiosk (Selected Concept)
* **Architecture:** Fixed wall-mounted or desktop touchscreen tablet equipped with a wide-angle USB webcam, QR/barcode scanner reader, and dynamic Dark Glassmorphism interface.
* **Workflow:**
  1. Student walks up to kiosk; camera detects student face or scans student ID QR code.
  2. Student places hardware components (e.g., ESP32, Servo Motor) under the overhead camera feed.
  3. AI Multimodal Vision model scans components, verifies stock, logs snapshot image, and displays safety warnings + pinouts.
  4. Instant checkout log is dispatched via SSE/WebSockets to the teacher dashboard.
* **Pros:** Highly reliable, centralized, hands-free face/barcode capture, zero reliance on student personal mobile phones.
* **Cons:** Physical queue forming if multiple students check out simultaneously.

#### Concept B: Teacher Mobile Assistant App
* **Architecture:** Mobile PWA used exclusively by lab teachers to scan student badges and components on their phones.
* **Workflow:** Teacher walks around lab, scans student badge, snaps component photo, and logs checkout manually.
* **Pros:** Highly mobile, low upfront hardware cost.
* **Cons:** Creates a severe teacher bottleneck during peak class start/end times; reduces student independence.

#### Concept C: Automated Smart Cabinet / RFID Locker Station
* **Architecture:** Custom hardware cabinet with solenoids, RFID tags on every component, and microcontrollers.
* **Workflow:** Student scans ID card; designated drawer unlocks; RFID reader detects removed items automatically.
* **Pros:** Extremely high physical security; automatic item tracking.
* **Cons:** Prohibitively expensive (> $1,500), complex hardware maintenance, tags easily fall off small sensors (e.g., MPU6050).

---

### 2. Decision Matrix

Each concept was scored from 1 (Poor) to 5 (Excellent) against our Part 1 Specifications:

| Specification Criteria | Weight | Concept A: Dedicated Lab Kiosk | Concept B: Teacher Mobile App | Concept C: Smart RFID Locker |
|------------------------|--------|--------------------------------|-------------------------------|------------------------------|
| **SPEC-01: Safety & Handling Warning** | 20% | **5** (Large kiosk display with pinouts) | 3 (Small phone screen) | 2 (No screen guidance) |
| **SPEC-02: Privacy & Data Security** | 15% | **4** (Local kiosk memory / QR fallback) | 3 (Photos on personal teacher device) | 5 (RFID hardware tag only) |
| **SPEC-03: Real-Time Performance** | 20% | **5** (Hardware webcam + instant API) | 4 (Cellular / mobile Wi-Fi latency) | 3 (Slow lock mechanism) |
| **SPEC-04: Zero-Cost / Budget Limit** | 20% | **5** (Next.js + Web browsers on existing tablet) | 5 (Existing teacher phone) | 1 (Expensive hardware lockers) |
| **SPEC-05: ID Card Print System** | 10% | **5** (Integrated print station UI) | 2 (No print station) | 2 (No print station) |
| **SPEC-06: RBAC & Access Control** | 15% | **5** (Dual Student Kiosk + Admin PIN mode) | 4 (Teacher app only) | 5 (Hardware lock) |
| **Weighted Total Score** | **100%** | **4.85 / 5.0 (WINNER)** | **3.55 / 5.0** | **2.95 / 5.0** |

**Justification:** Concept A (Dedicated Lab Kiosk) achieved the highest overall score (4.85/5.0). It balances zero deployment cost, superior UI real-estate for AI safety pinouts, high hardware independence, and instant QR/face recognition student logging.

---

## Part 4: Develop the Design — Technical Blueprint

### 1. Technology Stack Architecture
* **Frontend Framework:** Next.js 14+ (App Router, React 18, TypeScript 5).
* **Styling & Motion:** Tailwind CSS + Vanilla CSS tokens + Framer Motion / Motion springs adhering strictly to the **Apple Design Scheme** (`design-scheme.md`).
* **Database & Storage:** Supabase PostgreSQL database + Supabase Storage bucket (`component-snapshots`) with typed client.
* **AI & Vision:** Multi-provider client (`/app/api/recognize-component/route.ts`) supporting OpenRouter / Google Gemini Vision APIs for component part detection, condition analysis, pinouts, and handling instructions.
* **Face Recognition & Barcode Scanner:** `face-api.js` for client-side face landmark detection + `html5-qrcode` / custom video scanner for QR and Code 128 barcode recognition.
* **Printing Engine:** `jsbarcode` + `react-to-print` for rendering ISO/IEC 7810 ID-1 standard PVC student badge backings (85.6mm × 53.98mm).

---

### 2. Database Schema (Supabase PostgreSQL)

```sql
-- 1. Students Table
CREATE TABLE public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(50) UNIQUE NOT NULL, -- e.g., STU-8A-042
    full_name VARCHAR(100) NOT NULL,
    class_name VARCHAR(20) NOT NULL DEFAULT 'Class 8A',
    avatar_url TEXT,
    face_descriptor JSONB, -- Stored facial feature landmark embeddings (vector)
    qr_code_data TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Lab Inventory Table
CREATE TABLE public.inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL, -- Microcontroller, Sensor, Actuator, Power
    total_qty INT NOT NULL DEFAULT 1,
    available_qty INT NOT NULL DEFAULT 1,
    location_bin VARCHAR(50) NOT NULL, -- Bin A1, Shelf B2
    operating_voltage VARCHAR(20) NOT NULL, -- 3.3V, 5V
    pinout_summary TEXT,
    handling_notes TEXT,
    datasheet_url TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Checkout Logs Table
CREATE TABLE public.checkout_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    inventory_id UUID REFERENCES public.inventory(id) ON DELETE CASCADE,
    action_type VARCHAR(10) CHECK (action_type IN ('CHECKOUT', 'RETURN')) NOT NULL,
    snapshot_url TEXT, -- Uploaded photo captured during check-out/in
    ai_vision_raw JSONB, -- Raw vision response from Gemini/OpenRouter
    condition_status VARCHAR(50) DEFAULT 'Good Working Order',
    due_date TIMESTAMP WITH TIME ZONE,
    returned_at TIMESTAMP WITH TIME ZONE,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
```

---

### 3. Pre-Populated Seed Data

SpaceSync comes pre-loaded with standard STEM robotics lab hardware:
1. **ESP32 NodeMCU Development Board** (Microcontroller | 3.3V | Bin A-01 | Qty: 15)
2. **Arduino Uno R3 Microcontroller** (Microcontroller | 5V | Bin A-02 | Qty: 20)
3. **MPU6050 6-Axis Accelerometer & Gyroscope** (Sensor | 3.3V-5V | Bin B-04 | Qty: 12)
4. **SG90 Micro Servo Motor 9g** (Actuator | 4.8V-6.0V | Bin C-01 | Qty: 30)
5. **HC-SR04 Ultrasonic Distance Sensor** (Sensor | 5V | Bin B-02 | Qty: 25)

---

## Part 6: Final Submission Layout & Reflection

### 1. Document Cover Page & Project Information
* **Project Name:** SpaceSync
* **Tagline:** Intelligent STEM Lab Inventory & Autonomous Student Checkout Station
* **Repository:** [SpaceSync Workspace](file:///Users/roopalisingh/SpaceSync)
* **Author / Systems Architect:** Full-Stack AI Engineer

### 2. Meet the Team & Role Allocation
* **Systems Architecture & AI Integration:** Managed Next.js App Router, Gemini/OpenRouter multimodal vision API integration, SSE real-time state, and database design.
* **Frontend & Apple Fluid UI Design:** Implemented Apple Design Scheme (`design-scheme.md`) using dark glassmorphism, spring physics, dynamic tracking, and layout responsiveness.
* **Hardware & Vision Engineering:** Structured `face-api.js` client face detection, barcode card print engine, and hardware seed data cataloging.

### 3. Engineering Reflection on the System
Developing SpaceSync highlights the transformative potential of combining lightweight multimodal computer vision with real-time web architecture in educational STEM environments. By replacing tedious manual paper checkout logs with an autonomous AI kiosk, schools eliminate component loss while simultaneously turning borrowing into an interactive learning moment where students immediately view pinouts and operating specs upon component pickup.
