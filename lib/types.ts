/**
 * SpaceSync — Canonical Type Contracts (single source of truth)
 * -------------------------------------------------------------
 * These interfaces mirror BENCHMARK_SPEC.md §2 VERBATIM and are IMMUTABLE LAW
 * for every page, component, and API route in this app.
 *
 * Import types ONLY from '@/lib/types'. Never redeclare these shapes locally.
 */

/** A borrowable STEM hardware catalog entry. */
export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string; // "Microcontroller" | "Sensor" | "Actuator" | "Power"
  totalQty: number;
  availableQty: number;
  locationBin: string;
  operatingVoltage: string;
  pinoutSummary: string;
  handlingNotes: string;
  datasheetUrl: string;
  imageUrl: string;
}

/** A registered student of Class IX A with dual barcode + face enrollment. */
export interface StudentRecord {
  id: string;
  studentId: string; // Admission No e.g. I-16/1109
  fullName: string;
  className: string; // "Class IX A"
  avatarUrl: string;
  schoolBarcode: string; // SCH-IXA-1109
  spaceSyncBarcode: string; // SPSK-IXA-1109
  qrCodeData: string;
  authCode: string; // "123456"
  facePhotos: string[]; // 3 angles (Front, Left 30°, Right 30°)
  faceRegisteredAt: string; // ISO timestamp
}

/** One immutable row of the loan audit ledger (issue or return). */
export interface CheckoutLogRecord {
  id: string;
  studentId: string; // Admission No of borrower
  studentName: string; // Issued By
  inventoryId: string;
  itemName: string;
  actionType: 'CHECKOUT' | 'RETURN';
  timestamp: string; // Issue Time (ISO)
  returnTimestamp: string | null; // Return Time (ISO)
  returnedByName: string | null; // Returned By / Verified By
  dueDate: string;
  conditionStatus: string;
  snapshotUrl: string | null; // Issue Photo (data URL)
  componentPhoto: string | null;
  returnPhoto: string | null; // Return Photo
}

/* ------------------------------------------------------------------ */
/* Supporting contracts used by the store, SSE pipeline, and API layer */
/* ------------------------------------------------------------------ */

export type StockEventType = 'CHECKOUT' | 'RETURN' | 'RESTOCK' | 'RESET';

/** Payload broadcast by `GET /api/events` for every stock mutation. */
export interface StockEventPayload {
  itemId: string;
  sku: string;
  name: string;
  totalQty: number;
  availableQty: number;
  type: StockEventType;
  timestamp: string;
}

/** Arguments accepted by `checkoutItem()`. Only studentId + inventoryId required. */
export interface CheckoutInput {
  studentId: string; // StudentRecord.studentId (Admission No) OR StudentRecord.id
  inventoryId: string; // InventoryItem.id
  issuedByName?: string; // defaults to the student's own name
  snapshotUrl?: string | null; // mandatory live camera batch photo (data URL)
  dueDate?: string; // ISO date; defaults to now + 7 days
  conditionStatus?: string; // defaults to "Good"
}

/** Arguments accepted by `returnItem()`. */
export interface ReturnInput {
  logId: string; // CheckoutLogRecord.id of the open CHECKOUT row
  returnedByName?: string;
  returnPhoto?: string | null; // mandatory return photo (data URL)
  componentPhoto?: string | null;
  conditionStatus?: string;
}

/** Structured response contract of POST /api/recognize-component. */
export interface ComponentRecognition {
  partName: string;
  operatingVoltage: string;
  pinouts: string[];
  handlingPrecautions: string[];
  troubleshooting: string[];
}
