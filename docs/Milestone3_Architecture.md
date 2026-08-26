# Milestone 3 — Architecture

> Scope: Next.js 14 App Router layout, database schema (TypeScript interfaces),
> Supabase store methods, camera media stream handling, Server-Sent Events pipeline,
> batch checkout algorithms.
> Contracts live in `lib/types.ts` / `lib/seed-data.ts` / `lib/supabase.ts` and are
> immutable across all agents (see `BENCHMARK_SPEC.md` §0–§2).

---

## 1. Next.js 14 App Router Layout

```
tests/SpaceSync/
├── app/
│   ├── layout.tsx                 # root shell: fonts, globals.css import
│   ├── globals.css                # Apple Pitch Black Glassmorphism design system
│   ├── page.tsx                   # /               Landing hero + access cards + roster preview
│   ├── scan/page.tsx              # /scan           Face scanner kiosk ('use client')
│   ├── session/page.tsx           # /session        Student workspace, 4 tabs ('use client', reads ?studentId)
│   │   └── components/ReturnAuditCard.tsx   # dual-photo audit card (Tab 3)
│   ├── manual-entry/page.tsx      # /manual-entry   Command Center [Cmd 01..04]
│   ├── register-barcode/page.tsx  # /register-barcode  Dual barcode registration
│   ├── inventory/page.tsx         # /inventory      Real-time dashboard (SSE subscriber)
│   ├── print-barcode/page.tsx     # /print-barcode  ISO/IEC 7810 ID-1 print station
│   ├── admin/page.tsx             # /admin          PIN-8888 teacher portal
│   └── api/
│       ├── events/route.ts            # GET  → SSE stream of inventory stock changes
│       └── recognize-component/route.ts  # POST → vision inspection JSON
├── lib/
│   ├── types.ts                   # InventoryItem, StudentRecord, CheckoutLogRecord
│   ├── seed-data.ts               # STUDENTS, INVENTORY_ITEMS, CHECKOUT_LOGS
│   └── supabase.ts                # store + pub/sub helpers
└── docs/                          # this milestone suite + Milestones_Log.md
```

Routing rules:
- Any page touching hooks, camera, `EventSource`, or cart state starts with
  `'use client'`.
- `/session` reads `?studentId=` via `useSearchParams()` inside a `<Suspense/>`
  boundary (App Router CSR-bailout requirement).
- Configs (`package.json`, `tsconfig.json`, tailwind/postcss/next) are owned by the
  integrator; feature agents never edit them.

## 2. Database Schema (TypeScript interfaces)

Defined once in **`lib/types.ts`**, verbatim from the spec:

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

Relational view (Supabase projection when a real project is connected):

```
students(id PK, student_id UNIQUE, full_name, class_name, avatar_url,
         school_barcode UNIQUE, spacesync_barcode UNIQUE, qr_code_data,
         auth_code, face_photos jsonb[], face_registered_at timestamptz)

inventory_items(id PK, sku UNIQUE, name, category, total_qty int,
                available_qty int CHECK (available_qty BETWEEN 0 AND total_qty),
                location_bin, operating_voltage, pinout_summary,
                handling_notes, datasheet_url, image_url)

checkout_logs(id PK, student_id FK→students.student_id, student_name,
              inventory_id FK→inventory_items.id, item_name,
              action_type ENUM('CHECKOUT','RETURN'), timestamp timestamptz,
              return_timestamp timestamptz NULL, returned_by_name text NULL,
              due_date date, condition_status text,
              snapshot_url text NULL, component_photo text NULL, return_photo text NULL)
```

Seed data (`lib/seed-data.ts`): roster `STUDENTS` = Class IX A, admission numbers
I-16/1109…I-16/1114 (ADYANSH SHARMA, AKSHAJ MADIYAL, AKSHAJ MAHESHWARI, APOORV
MADHONIA, KAUSTAV CHOUDHARY, OJAS SINGH); catalog `INVENTORY_ITEMS` = ESP32 NodeMCU,
Arduino Uno R3, MPU6050, SG90 Micro Servo, HC-SR04; `CHECKOUT_LOGS` pre-populated with
representative CHECKOUT/RETURN pairs so Tab 3 and `/admin` render on first boot.

## 3. Store Methods (`lib/supabase.ts`)

Supabase Client with robust in-memory mock store fallback (module-level singleton):

| Export | Signature | Behavior |
|---|---|---|
| `getInventory` | `() => Promise<InventoryItem[]>` | Reads Supabase table when env-configured, else mock store |
| `getStudents` | `() => Promise<StudentRecord[]>` | Same duality for the roster |
| `checkoutItem` | `(studentId: string, items: { inventoryId: string; qty: number }[], snapshotUrl: string) => Promise<CheckoutLogRecord>` | Decrements `availableQty`, appends CHECKOUT record, calls `emitStockEvent()` |
| `returnItem` | `(logId: string, returnPhoto: string, conditionStatus?: string, returnedByName?: string) => Promise<CheckoutLogRecord>` | Increments stock, stamps `returnTimestamp`/`returnedByName`, emits stock event |
| `emitStockEvent` | `(payload: { inventoryId: string; availableQty: number; reason: 'CHECKOUT' \| 'RETURN' \| 'RESTOCK' \| 'RESET' }) => void` | Fans out to every SSE subscriber |
| `subscribeStockEvents` | `(handler: (evt: StockEventPayload) => void) => () => void` | In-process EventEmitter subscribe; returns unsubscribe |

Mock store guarantees: single module instance per server process, synchronous array
mutations wrapped in async signatures, and every mutation emitting exactly one stock
event — this is what keeps `/inventory` truthful under SSE.

## 4. Camera Media Stream Handling

Shared pattern for `/scan`, `/session` tabs 1–2 & enrollment modal, `/manual-entry`,
`/register-barcode`:

```ts
const stream = await navigator.mediaDevices.getUserMedia({
  video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
});
videoRef.current.srcObject = stream;

function captureFrame(): string {
  const canvas = document.createElement('canvas');
  canvas.width  = videoRef.current.videoWidth;
  canvas.height = videoRef.current.videoHeight;
  canvas.getContext('2d')!.drawImage(videoRef.current, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.8);   // data URL → snapshotUrl fields
}
```

Lifecycle rules:
1. Request permission only after an explicit user gesture (button press), not on mount.
2. Stop all tracks in cleanup (`stream.getTracks().forEach(t => t.stop())`) whenever
   the tab switches, modal closes, or component unmounts.
3. Capture produces JPEG data URLs at quality 0.8; these are stored directly into
   `CheckoutLogRecord.snapshotUrl` / `returnPhoto` and `StudentRecord.facePhotos`
   (3-angle enrollment: Front, Left 30°, Right 30°).
4. Permission-denied renders a glass fallback card pointing staff to `/manual-entry`.

## 5. Server-Sent Events (SSE) Pipeline

```
mutation (any route)                       broadcast                     clients
checkoutItem()/returnItem()/restock ─▶ emitStockEvent(payload) ─▶ GET /api/events
                                                                    │  text/event-stream
                                     ┌──────────────────────────────┘
                                     ▼
new ReadableStream({ start(controller) {
    const unsub = subscribeStockEvents(evt =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(evt)}\n\n`)));
    const ping = setInterval(() =>
        controller.enqueue(encoder.encode(': ping\n\n')), 25_000); // keep-alive
    request.signal.addEventListener('abort', () => { unsub(); clearInterval(ping); });
}})

client: const es = new EventSource('/api/events');
        es.onmessage = (e) => setStock(prev => merge(prev, JSON.parse(e.data)));
```

Properties: no auth required to *observe* aggregate stock; individual ledger rows stay
restricted to `/session` and `/admin` (Privacy Access Control Stream). Auto-reconnect
and last-event replay are delegated to native `EventSource`. Heartbeat comments every
25 s defeat proxy idle timeouts.

## 6. Batch Checkout Algorithm

Tab 1 collects a multi-component cart, then one transaction:

```
async function batchCheckout(cart: CartLine[], photoDataUrl: string) {
  // 1. Validate: photo is MANDATORY — empty data URL aborts before any write.
  if (!photoDataUrl.startsWith('data:image/')) throw new CheckoutError('PHOTO_REQUIRED');

  // 2. Availability pass — all-or-nothing reservation.
  const inv = await getInventory();
  for (const line of cart) {
    const item = inv.find(i => i.id === line.inventoryId);
    if (!item || item.availableQty < line.qty)
      throw new CheckoutError(`INSUFFICIENT_STOCK:${item?.sku ?? line.inventoryId}`);
  }

  // 3. Write phase: decrement each item, append ONE ledger row per line.
  for (const line of cart) {
    await checkoutItem(studentId, [line], photoDataUrl);
    // checkoutItem internally: availableQty -= qty → emitStockEvent → CHECKOUT log
  }
}
```

Invariants: stock can never go negative (checked pre-write); every emitted
`StockEventPayload` triggers SSE fan-out; the issue photograph is shared by the whole
batch but each `CheckoutLogRecord` remains independently returnable in Tab 2.
Due-date policy: `dueDate = timestamp + 7 days`; default `conditionStatus: "Good"`.

## 7. Return & Audit Algorithm

1. Tab 2 lists active loans = CHECKOUT records where `returnTimestamp === null`.
2. Mandatory return photo capture ⇒ `returnItem(logId, photo)` stamps
   `returnTimestamp`, `returnedByName` ("Verified By"), `conditionStatus`.
3. Tab 3 renders `ReturnAuditCard.tsx`: left pane = issue photo + timestamp +
   Issued By; right pane = return photo + Verified By — the side-by-side evidence pair.
4. `/admin` Master Photo Audit Stream lists the same ledger chronologically.
