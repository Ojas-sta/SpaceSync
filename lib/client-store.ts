/**
 * SpaceSync — client-side persistence bridge (browser localStorage).
 *
 * The kiosk pages (/manual-entry, /register-barcode, /print-barcode) run as
 * client components. Cross-page state (checkout ledger, barcode reassignment,
 * facial photo registration) is persisted here so that /session, /admin and
 * the print station observe the same records inside a browser session.
 *
 * Seed arrays from `@/lib/seed-data` act as the immutable baseline; local
 * edits are layered on top of them (merge-by-id). Server-side Supabase (see
 * `@/lib/supabase`) remains the source of truth when configured.
 */
import type { CheckoutLogRecord, StudentRecord } from "@/lib/types";
import { CHECKOUT_LOGS, STUDENTS } from "@/lib/seed-data";

const LEDGER_KEY = "spacesync.checkout-ledger.v1";
const STUDENT_OVERRIDES_KEY = "spacesync.student-overrides.v1";

function safeParse<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Checkout ledger                                                     */
/* ------------------------------------------------------------------ */

/** Full ledger = seed CHECKOUT_LOGS merged with locally recorded entries. */
export function loadLedger(): CheckoutLogRecord[] {
  if (typeof window === "undefined") return [...CHECKOUT_LOGS];
  const localEntries = safeParse<CheckoutLogRecord>(
    window.localStorage.getItem(LEDGER_KEY),
  );
  const seedIds = new Set(CHECKOUT_LOGS.map((log) => log.id));
  const fresh = localEntries.filter((log) => !seedIds.has(log.id));
  const editedSeeds = localEntries.filter((log) => seedIds.has(log.id));
  const editedIds = new Set(editedSeeds.map((log) => log.id));
  return [
    ...CHECKOUT_LOGS.map((log) =>
      editedIds.has(log.id)
        ? (editedSeeds.find((entry) => entry.id === log.id) as CheckoutLogRecord)
        : log,
    ),
    ...fresh,
  ].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/** Insert a new ledger record or replace an existing one (by id). */
export function upsertLog(record: CheckoutLogRecord): void {
  if (typeof window === "undefined") return;
  const existing = safeParse<CheckoutLogRecord>(
    window.localStorage.getItem(LEDGER_KEY),
  );
  const next = [record, ...existing.filter((log) => log.id !== record.id)];
  window.localStorage.setItem(LEDGER_KEY, JSON.stringify(next));
}

export function nextLogId(): string {
  const rand = Math.floor(Math.random() * 900 + 100);
  return `LOG-M${Date.now().toString(36).toUpperCase()}${rand}`;
}

/* ------------------------------------------------------------------ */
/* Student overrides (barcode reassignment, face registration)         */
/* ------------------------------------------------------------------ */

type StudentPatch = Partial<StudentRecord>;

function readOverrides(): Record<string, StudentPatch> {
  if (typeof window === "undefined") return {};
  const pairs = safeParse<[string, StudentPatch]>(
    window.localStorage.getItem(STUDENT_OVERRIDES_KEY),
  );
  return Object.fromEntries(pairs);
}

/** Students with local overrides applied (roster order preserved). */
export function loadStudents(): StudentRecord[] {
  const overrides = readOverrides();
  return STUDENTS.map((student) =>
    overrides[student.id]
      ? { ...student, ...overrides[student.id] }
      : { ...student },
  );
}

export function getStudentById(id: string): StudentRecord | undefined {
  return loadStudents().find((s) => s.id === id);
}

export function updateStudent(id: string, patch: StudentPatch): void {
  if (typeof window === "undefined") return;
  const pairs = safeParse<[string, StudentPatch]>(
    window.localStorage.getItem(STUDENT_OVERRIDES_KEY),
  );
  const map = Object.fromEntries(pairs);
  map[id] = { ...(map[id] ?? {}), ...patch };
  window.localStorage.setItem(
    STUDENT_OVERRIDES_KEY,
    JSON.stringify(Object.entries(map)),
  );
}

/** Resolve any kiosk credential to a student:
 *  admission no (I-16/1109), SCH- barcode, SPSK- barcode or 6-digit PIN. */
export function resolveStudent(input: string): StudentRecord | undefined {
  const needle = input.trim().toUpperCase();
  if (!needle) return undefined;
  return loadStudents().find(
    (s) =>
      s.studentId.toUpperCase() === needle ||
      s.schoolBarcode.toUpperCase() === needle ||
      s.spaceSyncBarcode.toUpperCase() === needle ||
      s.authCode === needle,
  );
}
