/**
 * SpaceSync — Data Layer (Supabase client with robust in-memory mock store)
 * -------------------------------------------------------------------------
 * The app runs fully offline against this module-level in-memory store.
 * If NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY are present,
 * getSupabaseClient() returns a real client for future table mirroring; all
 * read/write helpers below ALWAYS work regardless (mock-store fallback).
 *
 * Import ONLY via '@/lib/supabase'. Types come from '@/lib/types'.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  CHECKOUT_LOGS,
  INVENTORY_ITEMS,
  LOAN_PERIOD_DAYS,
  STUDENTS,
} from '@/lib/seed-data';
import type {
  CheckoutInput,
  CheckoutLogRecord,
  InventoryItem,
  ReturnInput,
  StockEventPayload,
  StudentRecord,
} from '@/lib/types';

/* ------------------------------ supabase client --------------------------- */

let cachedClient: SupabaseClient | null = null;

/** Returns a real Supabase client when env vars exist, otherwise null. */
export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  if (!cachedClient) cachedClient = createClient(url, anonKey);
  return cachedClient;
}

/* ------------------------------ in-memory store ---------------------------- */

const inventoryStore: InventoryItem[] = INVENTORY_ITEMS.map((item) => ({ ...item }));
const studentsStore: StudentRecord[] = STUDENTS.map((s) => ({ ...s, facePhotos: [...s.facePhotos] }));
const checkoutLogStore: CheckoutLogRecord[] = CHECKOUT_LOGS.map((log) => ({ ...log }));

let logCounter = checkoutLogStore.length;

/* -------------------------------- listeners ------------------------------- */

type StockListener = (event: StockEventPayload) => void;
const stockListeners = new Set<StockListener>();

function emit(eventType: StockEventPayload['type'], item: InventoryItem): void {
  const payload: StockEventPayload = {
    itemId: item.id,
    sku: item.sku,
    name: item.name,
    totalQty: item.totalQty,
    availableQty: item.availableQty,
    type: eventType,
    timestamp: new Date().toISOString(),
  };
  for (const listener of Array.from(stockListeners)) {
    try {
      listener(payload);
    } catch {
      // a broken SSE subscriber must never break a checkout/return
    }
  }
}

/** Broadcast an inventory mutation to every SSE subscriber (/api/events). */
export function emitStockEvent(event: StockEventPayload): void {
  for (const listener of Array.from(stockListeners)) {
    try {
      listener(event);
    } catch {
      // ignore subscriber failures
    }
  }
}

/** Subscribe to stock changes; returns an unsubscribe function. */
export function subscribeStockEvents(listener: StockListener): () => void {
  stockListeners.add(listener);
  return () => {
    stockListeners.delete(listener);
  };
}

/* ---------------------------------- reads --------------------------------- */

export function getInventory(): InventoryItem[] {
  return inventoryStore.map((item) => ({ ...item }));
}

export function getItemById(id: string): InventoryItem | undefined {
  return inventoryStore.find((item) => item.id === id);
}

export function getStudents(): StudentRecord[] {
  return studentsStore.map((s) => ({ ...s, facePhotos: [...s.facePhotos] }));
}

export function getStudentByStudentId(studentId: string): StudentRecord | undefined {
  return studentsStore.find((s) => s.studentId === studentId);
}

export function findStudentByBarcode(barcode: string): StudentRecord | undefined {
  return studentsStore.find(
    (s) =>
      s.schoolBarcode === barcode ||
      s.spaceSyncBarcode === barcode ||
      s.studentId === barcode
  );
}

export function getCheckoutLogs(): CheckoutLogRecord[] {
  return checkoutLogStore.map((log) => ({ ...log }));
}

export function getActiveLoans(studentId?: string): CheckoutLogRecord[] {
  return checkoutLogStore.filter(
    (log) =>
      log.actionType === 'CHECKOUT' &&
      log.returnTimestamp === null &&
      (studentId ? log.studentId === studentId : true)
  );
}

/* -------------------------------- mutations -------------------------------- */

function resolveStudent(input: string): StudentRecord | undefined {
  return (
    studentsStore.find((s) => s.id === input) ??
    studentsStore.find((s) => s.studentId === input)
  );
}

/** Issues one unit of an item to a student; decrements stock and emits SSE event. */
export function checkoutItem(input: CheckoutInput): CheckoutLogRecord {
  const student = resolveStudent(input.studentId);
  if (!student) throw new Error(`Unknown student: ${input.studentId}`);

  const item = getItemById(input.inventoryId);
  if (!item) throw new Error(`Unknown inventory item: ${input.inventoryId}`);
  if (item.availableQty <= 0) throw new Error(`Out of stock: ${item.name}`);

  item.availableQty -= 1;

  const dueDate =
    input.dueDate ??
    new Date(Date.now() + LOAN_PERIOD_DAYS * 24 * 60 * 60 * 1000).toISOString();

  logCounter += 1;
  const record: CheckoutLogRecord = {
    id: `log-${Date.now()}-${String(logCounter).padStart(4, '0')}`,
    studentId: student.studentId,
    studentName: input.issuedByName ?? student.fullName,
    inventoryId: item.id,
    itemName: item.name,
    actionType: 'CHECKOUT',
    timestamp: new Date().toISOString(),
    returnTimestamp: null,
    returnedByName: null,
    dueDate,
    conditionStatus: input.conditionStatus ?? 'Good',
    snapshotUrl: input.snapshotUrl ?? null,
    componentPhoto: null,
    returnPhoto: null,
  };
  checkoutLogStore.unshift(record);
  emit('CHECKOUT', item);
  return record;
}

/** Closes an open CHECKOUT row as RETURNED; restores stock and emits SSE event. */
export function returnItem(input: ReturnInput): CheckoutLogRecord {
  const openLoan = checkoutLogStore.find(
    (log) => log.id === input.logId && log.actionType === 'CHECKOUT'
  );
  if (!openLoan) throw new Error(`No open loan with id: ${input.logId}`);

  const item = getItemById(openLoan.inventoryId);
  if (item && item.availableQty < item.totalQty) item.availableQty += 1;

  openLoan.returnTimestamp = new Date().toISOString();
  openLoan.returnedByName = input.returnedByName ?? openLoan.studentName;
  openLoan.returnPhoto = input.returnPhoto ?? null;
  openLoan.componentPhoto = input.componentPhoto ?? openLoan.componentPhoto;
  openLoan.conditionStatus = input.conditionStatus ?? openLoan.conditionStatus;

  emit('RETURN', item ?? ({ id: openLoan.inventoryId } as InventoryItem));

  const updated: CheckoutLogRecord = { ...openLoan };
  // Keep the ledger append-style: the RETURN is recorded on the same row.
  return updated;
}

/* ------------------------------ admin controls ----------------------------- */

/** Adjusts available stock by delta (admin -1/+1/+5 restock controls). */
export function adjustStock(itemId: string, delta: number): InventoryItem | undefined {
  const item = getItemById(itemId);
  if (!item) return undefined;
  item.totalQty += delta > 0 ? delta : 0;
  item.availableQty = Math.max(0, Math.min(item.totalQty, item.availableQty + delta));
  emit(delta >= 0 ? 'RESTOCK' : 'CHECKOUT', item);
  return item;
}

/** Admin Emergency Reset: full restock + close every active checkout. */
export function emergencyReset(operatorName = 'ADMIN RESET'): void {
  for (const item of inventoryStore) {
    item.availableQty = item.totalQty;
    emit('RESET', item);
  }
  for (const log of checkoutLogStore) {
    if (log.actionType === 'CHECKOUT' && log.returnTimestamp === null) {
      log.returnTimestamp = new Date().toISOString();
      log.returnedByName = operatorName;
    }
  }
}

/** Clears every active checkout without restocking (admin "Clear Active Checkouts"). */
export function clearActiveCheckouts(operatorName = 'ADMIN RESET'): number {
  let cleared = 0;
  for (const log of checkoutLogStore) {
    if (log.actionType === 'CHECKOUT' && log.returnTimestamp === null) {
      log.returnTimestamp = new Date().toISOString();
      log.returnedByName = operatorName;
      cleared += 1;
    }
  }
  return cleared;
}
