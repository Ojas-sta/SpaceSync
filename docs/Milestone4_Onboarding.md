# Milestone 4 — Onboarding, Deployment & Operations Manual

> Scope: user onboarding guide, deployment manual, hardware component pinout
> cheatsheet, administrator troubleshooting procedures, API specifications.
> Audience: STEM lab instructors (primary), IT staff deploying the kiosk, and new
> contributors joining the SpaceSync codebase.

---

## 1. User Onboarding Guide

### 1.1 Students (Class IX A) — first session checklist

1. **Enroll your face.** At the kiosk (`/scan`), a staff member opens the enrollment /
   [Update Facial Recognition Photos] flow. Capture exactly **3 angles**: Front,
   Left 30°, Right 30°. Photos are saved to your `StudentRecord.facePhotos`.
2. **Collect your dual-barcode card** from `/print-barcode` (ISO/IEC 7810 ID-1,
   credit-card size): Code128 school barcode `SCH-IXA-1109` style, SpaceSync barcode
   `SPSK-IXA-1109` style, QR code, your photo and Admission No `I-16/1109`–`I-16/1114`.
3. **Log in.** Face scan ⇒ Login Verification Modal ⇒ enter your **Admission Barcode
   ID** or class PIN **123456**.
4. **Borrow.** In `/session` Tab 1: search the catalog, add components to your basket,
   adjust quantities with +/−, then take the **mandatory live camera batch photo** —
   checkout is impossible without it.
5. **Inspect before wiring.** Tab 4 · AI Component Specs shows pinouts and voltages;
   photograph an unknown board to get an instant match via the vision inspector.
6. **Return.** Tab 2: select the active loan, read the return policy, take the
   mandatory return photo. Tab 3 then shows both photos side-by-side in your audit
   ledger.

### 1.2 Instructors — first-week checklist

1. Memorize the **Admin PIN 8888**; never disclose it to students.
2. Practice `/manual-entry`: quick-select roster buttons + Command Menu
   ([Cmd 01] Issue w/ photo, [Cmd 02] Return w/ photo, [Cmd 03] View Loan Audit Trail,
   [Cmd 04] Reassign Barcodes).
3. Register any replacement barcodes at `/register-barcode` (binding rules in
   [Milestone 2 §4](./Milestone2_Ideas.md#4-dual-barcode-binding-logic)).
4. Review the Master Issue/Return Photo Audit Stream on `/admin` daily.
5. Use Catalog Inventory Controls for restock (+1/+5), Emergency Reset, clearing
   active checkouts, and adding new components.

## 2. Deployment Manual

### 2.1 Requirements

- Node.js ≥ 18.17 (Next.js 14), npm ≥ 9.
- A webcam (USB or built-in) visible to the browser; kiosk runs in Chromium-family
  browsers. Serve over `localhost` or HTTPS — browsers block `getUserMedia` on plain HTTP.
- Optional: Supabase project env vars (`NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Without them the built-in in-memory mock store
  is used automatically.

### 2.2 Install & run

```bash
cd tests/SpaceSync
npm install          # INTEGRATOR ONLY during swarm build-out
npm run build        # compiles all routes under strict TypeScript
npm start            # → next start -p 3005  → http://localhost:3005
```

Dev mode: `npm run dev`. Type check without emitting: `npx tsc --noEmit`.

### 2.3 Kiosk mode

```bash
chromium --kiosk http://localhost:3005/scan \
         --autoplay-policy=no-user-gesture-required \
         --use-fake-ui-for-media-stream      # auto-grant camera permission prompt
```

Auto-restart wrapper (systemd unit excerpt):

```ini
[Service]
WorkingDirectory=/opt/spacesync/tests/SpaceSync
ExecStart=/usr/bin/npm start
Restart=always
Environment=PORT=3005
```

### 2.4 Route smoke matrix

| Route | Expect |
|---|---|
| `/` | Hero metrics + access cards + roster preview render |
| `/scan` | Camera permission requested after tap; reticle overlay animates |
| `/session?studentId=<id>` | Banner + 4 tabs; ledger seeded |
| `/manual-entry`, `/register-barcode`, `/print-barcode` | Commands / barcode renders / ID-1 card |
| `/inventory` | Metrics update live when another tab checks out stock (SSE) |
| `/admin` | PIN gate rejects ≠8888; tabs render on success |

## 3. Hardware Component Pinout Cheatsheet

Seed catalog facts (also embedded per-item in `InventoryItem.pinoutSummary`):

### ESP32 NodeMCU Development Board — *3.3 V logic*
```
EN/RESET ──o  3V3  GND   GPIO must stay ≤3.3 V (NOT 5 V tolerant)
VP(GPIO36)─o  IO23 IO22  Power: micro-USB 5 V → onboard LDO
VN(GPIO39)─o  IO21 IO19  Strapping: GPIO0 & GPIO2 HIGH at boot for run mode
IO34───────o  IO18  IO5  Flash button = GPIO0 LOW + reset
```

### Arduino Uno R3 — *5 V logic*
```
D13/SCK o~ A0..A5    Power options: USB 5 V, VIN 7–12 V, or 5 V pin (regulated source only)
5V ○ GND ○ 3V3 ○     IOREF 5 V; never bridge 5 V ↔ 3V3 rails
                     To talk to ESP32: level-shift or series resistor divider on RX/TX
```

### MPU6050 6-Axis Gyro & Accelerometer — *3.3 V–5 V (onboard LDO)*
```
VCC o ADL o  8-pin header
GND o XDA o  I²C addr 0x68 (AD0 LOW) / 0x69 (AD0 HIGH)
SCL o INT o  SDA/SCL need pull-ups (most breakout boards include 4.7 kΩ)
SDA o XCL o  With ESP32: power at 3.3 V so the bus stays 3.3 V-safe
```

### SG90 Micro Servo Motor 9g — *4.8 V–6.0 V*
```
Orange = PWM signal (20 ms period; 1.0 ms ≈ 0°, 1.5 ms ≈ 90°, 2.0 ms ≈ 180°)
Red    = V+  (stall ≈ 650 mA — use external supply, NOT the MCU 5 V rail)
Brown  = GND (common ground with MCU)
```

### HC-SR04 Ultrasonic Distance Sensor — *5 V DC*
```
VCC o  Trigger: ≥10 µs HIGH pulse starts measurement
Trig o  Echo pulse width ∝ distance (150 µs–25 ms; >38 ms = no target)
Echo o  ECHO is 5 V → divide (e.g. 1 kΩ/2 kΩ) before ESP32 input
GND o  Cycle ≥ 60 ms between measurements to avoid echo aliasing
```

Universal handling: ESD strap for sensor boards; return every component to its
`locationBin`; log damage honestly — the photo audit trail will show it anyway.

## 4. Administrator Troubleshooting Procedures

| Symptom | Diagnosis | Fix |
|---|---|---|
| Camera black at `/scan` | Permission denied or non-secure origin | Re-grant camera permission; serve via localhost/HTTPS; fallback: `/manual-entry` |
| Face match fails repeatedly | Enrollment angles stale/poor light | `/admin` → Reset & Re-Setup Facial Recognition → re-capture 3 angles |
| Student PIN rejected | Typo or wrong tier | Student tier = `123456`, Admin tier = `8888`; PINs are not interchangeable upward |
| Barcode mismatch at registration | Suffix doesn't match admission seq | Binding rule: suffix of `SCH-/SPSK-…` must equal last segment of `studentId`; fix at [Cmd 04] |
| `/inventory` counts frozen | SSE dropped (proxy timeout, sleep) | `EventSource` reconnects automatically; hard refresh if server restarted (mock store resets) |
| Stock went negative-looking / drifted | Manual edits outside app | `/admin` → Emergency Reset restores seed quantities; Clear Active Checkouts closes open loans |
| Vision inspector returns "Unrecognized" | Low-confidence frame | Align board fully inside reticle, even lighting, retry; matcher is deterministic against seed catalog |
| Build/type errors after edit | Contract drift | Interfaces in `lib/types.ts` are immutable; re-read `BENCHMARK_SPEC.md` §2 before editing consumers |

Escalation path: instructor → IT deploy owner → repo maintainers. Always attach the
relevant rows from the `/admin` audit stream when escalating disputes.

## 5. API Specifications

### 5.1 `POST /api/recognize-component`

Request:

```jsonc
{
  "image": "data:image/jpeg;base64,/9j/4AA...", // required, base64 JPEG/PNG data URL
  "hint": "Sensor"                               // optional category hint
}
```

Response `200`:

```json
{
  "partName": "MPU6050 6-Axis Gyroscope & Accelerometer",
  "operatingVoltage": "3.3V-5V",
  "pinouts": ["VCC", "GND", "SCL", "SDA", "XDA", "XCL", "AD0", "INT"],
  "handlingPrecautions": [
    "Observe ESD precautions — sensitive MEMS die",
    "Power at 3.3 V when sharing the I²C bus with ESP32"
  ],
  "troubleshooting": [
    "No ACK on I²C: verify pull-ups and address 0x68 vs 0x69 (AD0)",
    "Constant zero readings: check SDA/SCL swap and 3.3 V rail"
  ]
}
```

Errors: `400` malformed base64 / missing `image`; `413` oversized payload;
low-confidence matches return `partName: "Unrecognized component"` with generic safety
precautions rather than failing. Implementation: deterministic heuristic matcher
against `INVENTORY_ITEMS` — no external API keys, network-free.

### 5.2 `GET /api/events` (Server-Sent Events)

- Response headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`,
  `Connection: keep-alive`.
- Message frame: `data: {"inventoryId":"...","availableQty":3,"reason":"CHECKOUT"}\n\n`.
- Heartbeat comment every ~25 s (`: ping`) keeps intermediaries from closing the stream.
- Terminal behavior: client disconnect aborts the stream; server unsubscribes the
  listener via `subscribeStockEvents()`'s returned unsubscribe function.
- Event `reason` enum: `CHECKOUT | RETURN | RESTOCK | RESET`.

### 5.3 Store-level contract (consumed by pages, implemented by `lib/supabase.ts`)

```
getInventory(): Promise<InventoryItem[]>
getStudents(): Promise<StudentRecord[]>
checkoutItem(studentId, items: {inventoryId, qty}[], snapshotUrl): Promise<CheckoutLogRecord>
returnItem(logId, returnPhoto, conditionStatus?, returnedByName?): Promise<CheckoutLogRecord>
emitStockEvent(payload: {inventoryId, availableQty, reason}): void
subscribeStockEvents(handler): () => void   // returns unsubscribe
```

Import these only via `@/lib/supabase`, types via `@/lib/types`, seeds via
`@/lib/seed-data` — see [`./Milestone3_Architecture.md`](./Milestone3_Architecture.md#3-store-methods-libsupabasets).
