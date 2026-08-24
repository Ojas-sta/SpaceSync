# Handoff Report: Scanner Kiosk & AI Multimodal Vision Audit

## 1. Observation

1. **Incorrect Fetch URL in Scanner Kiosk (`app/scan/page.tsx:109`)**:
   ```typescript
   109: const response = await fetch('/app/api/recognize-component', {
   110:   method: 'POST',
   111:   headers: { 'Content-Type': 'application/json' },
   112:   body: JSON.stringify({
   113:     itemName: item.name,
   114:     sku: item.sku,
   115:     category: item.category,
   116:   }),
   117: });
   ```
   Next.js App Router exposes API routes under `/api/*`, not `/app/api/*`. Calling `/app/api/recognize-component` results in a 404 response in Next.js, causing execution to always enter the `catch (err)` fallback block.

2. **Hardcoded ESP32 Fallback in Multimodal Vision API (`app/api/recognize-component/route.ts:54-73`)**:
   ```typescript
   54: if (!visionAnalysis) {
   55:   visionAnalysis = {
   56:     partName: itemName || 'ESP32 NodeMCU Development Board',
   57:     sku: sku || 'MCU-ESP32-DEV',
   58:     category: category || 'Microcontroller',
   59:     operatingVoltage: '3.3V Logic (5V USB Input)',
   60:     condition: 'Good Working Order (Verified via Multimodal Vision AI)',
   61:     pinouts: '36 GPIO pins: PWM, ADC (12-bit), DAC, SPI, I2C, UART, Capacitive Touch sensor pins.',
   62:     handlingWarnings: [
   63:       '3.3V Logic Limit: Never supply 5V directly to GPIO pins to avoid burning internal transistors.',
   ...
   ```
   Regardless of whether Arduino Uno, MPU6050, SG90, or HC-SR04 is requested, the fallback returns 3.3V voltage, 36 GPIO ESP32 pinouts, and ESP32 warnings.

3. **Admin PIN Lock Verification (`app/scan/page.tsx:164-174`)**:
   ```typescript
   164: const handleUnlockAdmin = (e: React.FormEvent) => {
   165:   e.preventDefault();
   166:   if (pinInput === '8888') {
   167:     setIsAdminLocked(false);
   168:     setShowPinModal(false);
   169:     setPinInput('');
   170:     setPinError(false);
   171:   } else {
   172:     setPinError(true);
   173:   }
   174: };
   ```
   PIN `8888` correctly unlocks `isAdminLocked`, and invalid PINs show `"Incorrect PIN. Try 8888."`. However, when `isAdminLocked === false`, no administrative management panel or override actions are displayed in the UI (only the lock icon turns into an emerald unlock icon).

4. **Barcode Scanner Mode Missing Input/Decoding (`app/scan/page.tsx:198-218`)**:
   `scanMode` toggles between `'face'` and `'barcode'`, but in `'barcode'` mode there is no barcode input field, no barcode laser scan animation, and `html5-qrcode` is not mounted.

5. **No Camera Frame Capture for AI Vision Snapshot (`app/scan/page.tsx:102-117`)**:
   `handleAnalyzeComponentSnapshot` does not capture the current video frame from `<video ref={videoRef}>` to base64 image data URL.

6. **Type and Format Discrepancies**:
   - `PROJECT.md:53` specifies `pinouts: string[]` while `route.ts:61` provides a single formatted string.
   - `PROJECT.md:44` specifies `{ image: string }` while `route.ts:6` reads `const { itemName, sku, category, imageBase64 } = body;`.

---

## 2. Logic Chain

1. **Routing Bug (Observation 1)**:
   - In Next.js App Router, file `app/api/recognize-component/route.ts` creates the endpoint `/api/recognize-component`.
   - The frontend in `app/scan/page.tsx:109` fetches `/app/api/recognize-component`.
   - Therefore, the client receives a 404 response, fails JSON parsing or triggers an error, and falls back to client-side synthetic data without ever hitting the API route.
   - *Conclusion*: Update fetch path to `/api/recognize-component`.

2. **Catalog Fallback Defect (Observation 2)**:
   - The API route provides structured data for offline / zero-key operation.
   - Currently, it only contains a single static object for ESP32. When an Arduino Uno (`inv-ard-uno-002`) or HC-SR04 sensor (`inv-hcsr04-005`) is submitted, the API returns incorrect microcontroller pinouts and 3.3V warnings for a 5V sensor.
   - *Conclusion*: Implement a deterministic lookup map for all 5 pre-populated seed hardware items (ESP32, Arduino Uno, MPU6050, SG90, HC-SR04) plus a dynamic fallback for arbitrary components.

3. **Admin Mode UI Completeness (Observation 3)**:
   - The PIN validation logic for `8888` functions as expected.
   - However, unlocking admin mode currently provides no actionable value to the lab instructor because no override controls are rendered.
   - *Conclusion*: Render an Admin Override Panel when `isAdminLocked === false` with quick lab actions (Stock Reset, Restock All +5, Clear Checkouts, Maintenance Lock).

4. **Barcode Mode Functionality (Observation 4)**:
   - Students possess ID cards with Code 128 barcodes and QR codes (`STU-8A-001-ALEX`).
   - Barcode mode in the kiosk currently lacks text/scanner input or laser scanner visuals.
   - *Conclusion*: Add a barcode input field with instant submit/Enter handling (for USB wedge scanners and manual typing), simulated barcode triggers, and laser scan line animation.

5. **Live Camera Snapshot (Observation 5)**:
   - When a component is held up to the camera, capturing an offscreen canvas snapshot (`canvas.toDataURL('image/jpeg')`) provides genuine multimodal base64 image data to pass to `/api/recognize-component`.
   - *Conclusion*: Add canvas frame snapshot capture to `handleAnalyzeComponentSnapshot`.

---

## 3. Caveats

- **No Caveats** on root causes: all identified issues are reproducible from code inspection.
- The external OpenRouter / Gemini API requires valid API keys in `.env.local`; offline deterministic seed catalog fallback must remain 100% robust and accurate in the absence of API keys.

---

## 4. Conclusion

The Scanner Kiosk and AI Vision Subsystems are architecturally sound but require specific, targeted fixes:
1. Fix API route URLs (`/api/recognize-component` and `/api/events`).
2. Implement item-specific knowledge base for all 5 seed items in `/app/api/recognize-component/route.ts`.
3. Implement Barcode scan input and scan line animation in `/app/scan/page.tsx`.
4. Render Admin Override Controls when unlocked with PIN `8888`.
5. Implement canvas video snapshot capture for base64 image transmission.

---

## 5. Verification Method

1. **TypeScript Type Check**:
   ```bash
   npx tsc --noEmit
   ```
2. **Next.js Production Build**:
   ```bash
   npm run build
   ```
3. **API Route Direct Test**:
   Send POST requests to `/api/recognize-component` for each of the 5 SKUs (`MCU-ESP32-DEV`, `MCU-ARD-UNO-R3`, `SEN-IMU-6050`, `ACT-SER-SG90`, `SEN-ULT-HCSR04`) and verify that each item returns its respective voltage, pinouts, and handling warnings.
4. **Admin PIN Test**:
   - Submit PIN `1234` → verify error state `"Incorrect PIN. Try 8888."` and admin locked.
   - Submit PIN `8888` → verify modal closes, `isAdminLocked` becomes `false`, and Admin Control Panel appears.
5. **Barcode Scan Test**:
   - Type or scan `STU-8A-001-ALEX` → verify immediate recognition of Alex Chen.
