# Comprehensive Audit: Scanner Kiosk & AI Multimodal Vision Subsystems

## Executive Summary
SpaceSync's Scanner Kiosk (`/app/scan/page.tsx`) and Multimodal AI Vision API (`/app/api/recognize-component/route.ts`) provide the core student check-in, component recognition, and checkout workflow for the Class 8A STEM lab. This audit identified **3 critical bugs**, **4 major functional gaps**, and **several UI/UX and type-safety refinement opportunities** that must be addressed by the implementation team.

---

## 1. Findings Matrix

| Ref | Subsystem | Severity | Category | Issue Description | Impact |
|---|---|---|---|---|---|
| **F-01** | Scanner Kiosk | **Critical** | API Routing | Fetch URL in `page.tsx` calls `/app/api/recognize-component` instead of `/api/recognize-component` | 404 error on every vision API request; forces client into catch block |
| **F-02** | AI Vision API | **Critical** | Data Integrity | Static fallback in `route.ts` hardcodes ESP32 specs for all 5 components (Arduino, MPU6050, SG90, HC-SR04) | Inaccurate pinouts, voltages, and warnings displayed for non-ESP32 items |
| **F-03** | AI Vision API | **High** | API Contract | Parameter name discrepancy (`imageBase64` vs `image` vs `itemName`) and lack of markdown fence stripping for LLM JSON | LLM markdown-wrapped JSON fails `JSON.parse`; client image payloads ignored |
| **F-04** | Scanner Kiosk | **High** | Feature Gap | Barcode mode toggle exists but `html5-qrcode` / manual barcode scanner input is not implemented | Inability to scan physical student ID cards or enter barcode strings |
| **F-05** | Scanner Kiosk | **High** | Feature Gap | Admin PIN 8888 unlocks kiosk state, but no admin controls / overrides panel is rendered | Admin unlock does not expose actionable controls (e.g. stock reset, clear sessions) |
| **F-06** | Scanner Kiosk | **Medium** | Camera & Vision | No canvas snapshot capture from live webcam feed | Live camera frames cannot be converted to base64 images for AI inspection |
| **F-07** | Scanner Kiosk | **Medium** | UI / Workflow | Face recognition lacks timed auto-detection simulation / biometric match trigger | Requires manual card clicking in simulator rather than automatic recognition feel |
| **F-08** | Design Scheme | **Low** | UI Polish | Pinout summary rendering assumes string; potential crash if API returns array | Type safety & rendering resilience |

---

## 2. Detailed Subsystem Analysis

### 2.1 Scanner Kiosk (`app/scan/page.tsx`)

#### A. Webcam Scanner Feed & Face Recognition Reticle
1. **Live Camera Feed (`navigator.mediaDevices.getUserMedia`)**:
   - Correctly requests `{ video: { facingMode: 'user' } }` and streams to `<video ref={videoRef}>`.
   - Fallback simulation displays when camera is unavailable.
   - Stream tracks properly cleaned up on unmount (`stream.getTracks().forEach(t => t.stop())`).
   - **Gap**: There is no camera frame snapshot helper (using an offscreen `<canvas>`) to extract a JPEG base64 data URL when clicking "Analyze Component".
2. **Face Recognition Reticle**:
   - Uses `setInterval` to simulate a dynamic face bounding box over the video feed.
   - Correctly matches Class 8A student records (`Alex Chen`, `Maya Lin`, `Liam Patel`, `Sophia Rodriguez`).
   - **Gap**: Face detection only simulates bounding boxes; it never initiates an auto-lock / auto-recognition timer to automatically check in a student without manual button clicking. Adding an "Auto-Lock Face" feature or 3-second face hold countdown greatly enhances kiosk autonomy.

#### B. QR & Code 128 Barcode Scanner Fallbacks
1. **Mode Switcher**:
   - The UI includes toggle buttons for "Face Scanner" and "Barcode Scanner".
2. **Missing Implementation**:
   - In `PROJECT.md`, `html5-qrcode` and manual entry are specified. In `package.json`, `html5-qrcode` is installed.
   - In `app/scan/page.tsx`, `html5-qrcode` is not imported or mounted.
   - There is no text input for physical barcode scanners (USB keyboard wedge) or manual student ID entry (`STU-8A-001`, `STU-8A-001-ALEX`).
   - When in Barcode mode, the scanner reticle should display a horizontal laser line scan animation and an immediate barcode input / scan simulator matching `studentId` or `qrCodeData`.

#### C. Shared Kiosk Admin PIN Lock Modal (`8888`)
1. **Verification Logic**:
   - Form checks `pinInput === '8888'`.
   - If correct: `isAdminLocked` set to `false`, modal closed, error cleared.
   - If incorrect: `pinError` set to `true`, error message `"Incorrect PIN. Try 8888."` displayed.
2. **Missing Admin Controls**:
   - Once unlocked (`isAdminLocked === false`), the header button turns emerald with an unlocked icon, but **no administrative management panel or override tools are rendered**.
   - Admins should be provided with an Admin Override Bar / Panel with actions:
     - Reset Kiosk State & Active Session
     - Quick Inventory Stock Replenishment (+5 units to all items)
     - Clear Checkouts / Return All Items
     - Toggle Station Maintenance Lock
     - Manual Student Selection Override

---

### 2.2 Multimodal AI Vision API (`app/api/recognize-component/route.ts`)

#### A. Endpoint Routing & Input Contract
1. **Routing Fix**:
   - Next.js App Router routes located at `app/api/recognize-component/route.ts` are reached at `/api/recognize-component` (not `/app/api/recognize-component`).
2. **Request Body Normalization**:
   - Request body should flexibly accept:
     ```typescript
     const { itemName, sku, category, image, imageBase64, mimeType } = body;
     const base64Data = image || imageBase64;
     ```
3. **Multimodal LLM Integration**:
   - OpenRouter / Gemini API call should safely handle markdown-wrapped responses (` ```json ... ``` `).
   - If `GEMINI_API_KEY` or `OPENROUTER_API_KEY` is present, execute multimodal visual prompt; otherwise execute deterministic structured catalog fallback.

#### B. Coverage for All 5 Pre-Populated Seed Items
The fallback engine must have exact, rich technical specifications for each item:

1. **ESP32 NodeMCU Development Board** (`MCU-ESP32-DEV` / `inv-esp32-001`):
   - Operating Voltage: `3.3V Logic (5V USB Input)`
   - Pinouts: `36 GPIOs: PWM, ADC (12-bit), DAC, SPI, I2C, UART, Capacitive Touch pins`
   - Warnings: `3.3V Logic Limit: 5V on GPIO pins permanently destroys gates. ESD sensitive.`
   - Troubleshooting: `Hold BOOT button when uploading. Check CP2102/CH340 driver.`

2. **Arduino Uno R3 Microcontroller** (`MCU-ARD-UNO-R3` / `inv-ard-uno-002`):
   - Operating Voltage: `5V Operating (7-12V Vin DC Jack)`
   - Pinouts: `14 Digital I/O (6 PWM outputs), 6 Analog Inputs (10-bit ADC), 16MHz Crystal`
   - Warnings: `Vin jack DC power must not exceed 12V to avoid onboard regulator thermal shutdown.`
   - Troubleshooting: `Select ATmega328P processor in IDE. Verify COM port loopback test.`

3. **MPU6050 6-Axis Gyroscope & Accelerometer** (`SEN-IMU-6050` / `inv-mpu6050-003`):
   - Operating Voltage: `3.3V - 5V (Onboard Low-Dropout Regulator)`
   - Pinouts: `I2C Interface (Address 0x68 when AD0 is GND, 0x69 when AD0 is 3.3V), VCC, GND, SCL, SDA, XDA, XCL, INT`
   - Warnings: `Avoid mechanical drops during active gyro calibration. Ensure 4.7k pullups on SDA/SCL.`
   - Troubleshooting: `Run I2C scanner sketch to verify bus address. Check solder joints on header pins.`

4. **SG90 Micro Servo Motor 9g** (`ACT-SER-SG90` / `inv-sg90-004`):
   - Operating Voltage: `4.8V - 6.0V DC`
   - Pinouts: `3-Pin Header: Orange (PWM Control Signal, 50Hz/20ms period), Red (VCC +5V), Brown (GND Ground)`
   - Warnings: `Do not rotate motor shaft manually when powered off (prevents nylon gear teeth stripping). Never power servo directly from microcontroller 5V rail under heavy loads.`
   - Troubleshooting: `If servo jitters, add 100uF decoupling capacitor across VCC and GND. Verify PWM pulse width is 1.0ms - 2.0ms.`

5. **HC-SR04 Ultrasonic Distance Sensor** (`SEN-ULT-HCSR04` / `inv-hcsr04-005`):
   - Operating Voltage: `5V DC`
   - Pinouts: `4-Pin Header: VCC (5V), Trig (Trigger Input), Echo (Echo Output Pulse), GND (Ground)`
   - Warnings: `Echo pin outputs 5V TTL pulse; use voltage divider (1k / 2k resistor) when connecting to 3.3V microcontrollers (ESP32/Raspberry Pi).`
   - Troubleshooting: `Ensure trigger pulse is at least 10us HIGH. Check target angle is within 15-degree conical beam.`

6. **Fallback for Unknown / Arbitrary STEM Items**:
   - Heuristic fallback returning generalized voltage tolerances, grounding warnings, and pinout safety checklists based on category.

---

## 3. UI/UX Polish & Apple Design Scheme Compliance

1. **Fluid Motion & Visual Feedback**:
   - Implement continuous visual feedback for scanning states:
     - Blue pulsing reticle for Face Search
     - Amber laser sweep line for Barcode Search
     - Emerald confirmation glow and spring pop-in on Student Recognition
     - Cyan pulse with waveform/sparkles during Multimodal AI inference
2. **Kiosk Ergonomics**:
   - Quick-action chips and high-contrast buttons for touch-screen operation.
   - Clear 2-step progress indicator: `[1] Student Identification` → `[2] Hardware AI Verification & Checkout`.
   - Dismissible and clear PIN modal with keypad touch support or keyboard autofocus.

---

## 4. Recommended Implementation Refinements for Worker

### Recommendation 1: Fix API Route & Full Fallback Catalog in `/app/api/recognize-component/route.ts`
- Fix endpoint to accept `image`, `imageBase64`, `itemName`, `sku`, and `category`.
- Implement rich item-specific catalog lookup covering all 5 seed items plus dynamic fallback.
- Support markdown fence stripping for LLM JSON output.
- Support `GEMINI_API_KEY` and `OPENROUTER_API_KEY`.

### Recommendation 2: Update `/app/scan/page.tsx`
- Fix fetch call to `/api/recognize-component` (remove `/app`).
- Implement real canvas frame snapshot extraction from `<video>` element.
- Implement Barcode Scanner mode with laser line animation, manual barcode input field (with instant Enter / USB scanner support), and barcode simulator triggers for all Class 8A student badges.
- Implement face auto-lock / auto-recognition simulation option.
- Implement Admin Control Panel when `isAdminLocked === false` (allowing stock restock, session reset, checkout clearing, and manual student assignment).
- Add resilient rendering for `pinouts` (support both array of strings and formatted string).

### Recommendation 3: Fix SSE Endpoint URL in `/app/inventory/page.tsx`
- Ensure `EventSource('/api/events')` is used instead of `/app/api/events`.
