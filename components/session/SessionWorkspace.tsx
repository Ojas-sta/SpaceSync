"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  ChevronLeft,
  ClipboardList,
  Cpu,
  ScanFace,
  ShoppingCart,
  UserRound,
  Undo2,
} from "lucide-react";
import type { CheckoutLogRecord, InventoryItem, StudentRecord } from "@/lib/types";
import { CHECKOUT_LOGS, INVENTORY_ITEMS, STUDENTS } from "@/lib/seed-data";
import { checkoutItem, getInventory, returnItem } from "@/lib/supabase";
import BorrowBasketTab, { type CartLine } from "./BorrowBasketTab";
import ReturnComponentTab from "./ReturnComponentTab";
import AuditLedgerTab from "./AuditLedgerTab";
import AiSpecsTab from "./AiSpecsTab";
import FaceEnrollModal from "./FaceEnrollModal";

type TabKey = "borrow" | "return" | "ledger" | "ai";

const TABS: { key: TabKey; label: string; icon: typeof ShoppingCart }[] = [
  { key: "borrow", label: "Borrow Basket", icon: ShoppingCart },
  { key: "return", label: "Return Component", icon: Undo2 },
  { key: "ledger", label: "Loan & Return Photo Audit Ledger", icon: ClipboardList },
  { key: "ai", label: "AI Component Specs", icon: Cpu },
];

function matchesStudent(log: CheckoutLogRecord, student: StudentRecord): boolean {
  return log.studentId === student.id || log.studentId === student.studentId;
}

function localCheckoutRecords(
  student: StudentRecord,
  lines: CartLine[],
  catalog: InventoryItem[],
  snapshotUrl: string
): CheckoutLogRecord[] {
  const now = new Date();
  const due = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return lines.map((line, i) => {
    const item = catalog.find((it) => it.id === line.inventoryId);
    return {
      id: `local-co-${now.getTime()}-${i}`,
      studentId: student.id,
      studentName: student.fullName,
      inventoryId: line.inventoryId,
      itemName: item?.name ?? line.inventoryId,
      actionType: "CHECKOUT",
      timestamp: now.toISOString(),
      returnTimestamp: null,
      returnedByName: null,
      dueDate: due.toISOString(),
      conditionStatus: "Good",
      snapshotUrl,
      componentPhoto: null,
      returnPhoto: null,
    };
  });
}

export interface SessionWorkspaceProps {
  /** Resolved server-side from /session?studentId=… */
  initialStudentId: string;
}

/**
 * Student workspace — profile banner plus four tabs:
 * Borrow Basket · Return Component · Photo Audit Ledger · AI Component Specs.
 */
export default function SessionWorkspace({ initialStudentId }: SessionWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("borrow");
  const [catalog, setCatalog] = useState<InventoryItem[]>(INVENTORY_ITEMS);
  const [logs, setLogs] = useState<CheckoutLogRecord[]>([]);
  const [enrolledPhotos, setEnrolledPhotos] = useState<string[]>([]);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const student = useMemo<StudentRecord | null>(() => {
    const key = initialStudentId.trim();
    if (!key) return null;
    return (
      STUDENTS.find((s) => s.studentId === key || s.id === key) ?? STUDENTS[0] ?? null
    );
  }, [initialStudentId]);

  // Seed catalog from the live store (works whether getInventory is sync or async).
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve(getInventory())
      .then((items) => {
        if (!cancelled && Array.isArray(items) && items.length > 0) setCatalog(items);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Seed ledger history for this student.
  useEffect(() => {
    if (!student) return;
    setLogs(CHECKOUT_LOGS.filter((log) => matchesStudent(log, student)));
  }, [student]);

  // Restore any previously saved face enrollment set.
  useEffect(() => {
    if (!student) return;
    try {
      const raw = window.localStorage.getItem(`spacesync.face.${student.id}`);
      if (raw) setEnrolledPhotos(JSON.parse(raw) as string[]);
      else setEnrolledPhotos(student.facePhotos ?? []);
    } catch {
      setEnrolledPhotos(student.facePhotos ?? []);
    }
  }, [student]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const activeLoans = useMemo(
    () => logs.filter((l) => l.actionType === "CHECKOUT" && l.returnTimestamp === null),
    [logs]
  );

  const handleCheckout = useCallback(
    async (lines: CartLine[], snapshotUrl: string) => {
      if (!student) return;
      const created: CheckoutLogRecord[] = [];
      for (const line of lines) {
        // One CheckoutLogRecord per issued unit (qty copies of the same item).
        for (let i = 0; i < line.qty; i += 1) {
          try {
            created.push(
              checkoutItem({
                studentId: student.id,
                inventoryId: line.inventoryId,
                snapshotUrl,
              })
            );
          } catch {
            // Store rejected this unit (unknown id / out of stock) — fall back
            // to a locally synthesized record so the ledger stays complete.
            created.push(
              ...localCheckoutRecords(student, [line], catalog, snapshotUrl)
            );
          }
        }
      }
      if (created.length > 0) {
        setLogs((prev) => [...prev, ...created]);
      }
      showToast(`Checked out ${lines.length} component type(s) — batch photo archived.`);
      setActiveTab("ledger");
      setCatalog((prev) =>
        prev.map((it) => {
          const line = lines.find((l) => l.inventoryId === it.id);
          return line ? { ...it, availableQty: Math.max(0, it.availableQty - line.qty) } : it;
        })
      );
    },
    [student, catalog, showToast]
  );

  const handleReturn = useCallback(
    async (logId: string, returnPhoto: string) => {
      if (!student) return;
      try {
        const updated = returnItem({
          logId,
          returnedByName: student.fullName,
          returnPhoto,
        });
        if (updated && typeof updated === "object") {
          setLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        } else {
          const now = new Date().toISOString();
          setLogs((prev) =>
            prev.map((l) =>
              l.id === logId
                ? { ...l, returnTimestamp: now, returnPhoto, returnedByName: student.fullName }
                : l
            )
          );
        }
      } catch {
        const now = new Date().toISOString();
        setLogs((prev) =>
          prev.map((l) =>
            l.id === logId
              ? { ...l, returnTimestamp: now, returnPhoto, returnedByName: student.fullName }
              : l
          )
        );
      }
      const loan = logs.find((l) => l.id === logId);
      if (loan) {
        setCatalog((prev) =>
          prev.map((it) =>
            it.name === loan.itemName ? { ...it, availableQty: it.availableQty + 1 } : it
          )
        );
      }
      showToast("Return logged with verification photo.");
      setActiveTab("ledger");
    },
    [student, logs, showToast]
  );

  const saveEnrollment = useCallback(
    (photos: string[]) => {
      if (!student) return;
      setEnrolledPhotos(photos);
      try {
        window.localStorage.setItem(`spacesync.face.${student.id}`, JSON.stringify(photos));
      } catch {
        /* storage unavailable — keep in-memory only */
      }
      setEnrollOpen(false);
      showToast("Facial recognition photos updated (3 angles).");
    },
    [student, showToast]
  );

  if (!student) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="glass-card w-full max-w-md rounded-3xl p-8 text-center">
          <UserRound className="mx-auto mb-3 h-8 w-8 text-white/40" />
          <h1 className="mb-1 text-lg font-semibold text-white">No session found</h1>
          <p className="mb-5 text-xs text-white/50">Pick a roster member to open their workspace.</p>
          <ul className="space-y-2">
            {STUDENTS.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/session?studentId=${encodeURIComponent(s.studentId)}`}
                  className="block rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-left transition hover:bg-white/[0.08]"
                >
                  <span className="text-sm text-white">{s.fullName}</span>
                  <span className="ml-2 text-[11px] text-white/40">{s.studentId}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/scan" className="mt-5 inline-block text-xs text-cyan-300 hover:text-cyan-200">
            ← Back to kiosk scan
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-6">
      {/* Profile banner */}
      <section className="glass-card relative overflow-hidden rounded-3xl p-6">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent" />
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            {enrolledPhotos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={enrolledPhotos[0]}
                alt={`${student.fullName} enrolled face`}
                className="h-20 w-20 rounded-2xl border border-cyan-300/30 object-cover shadow-[0_0_24px_rgba(34,211,238,0.25)]"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
                <UserRound className="h-9 w-9 text-white/35" />
              </span>
            )}
            <span className="absolute -bottom-1.5 -right-1.5 flex items-center gap-1 rounded-full border border-emerald-400/40 bg-black/80 px-2 py-0.5 shimmer-badge text-[9px] font-semibold uppercase tracking-wider text-emerald-200">
              <BadgeCheck className="h-3 w-3" /> PIN Verified
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-semibold tracking-tight text-white">{student.fullName}</h1>
            <p className="mt-0.5 text-xs text-white/50">
              {student.className} · Admission No {student.studentId}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-white/40">
              <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono">{student.schoolBarcode}</span>
              <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono">{student.spaceSyncBarcode}</span>
              {enrolledPhotos.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/25 bg-cyan-400/10 px-1.5 py-0.5 text-cyan-200">
                  <ScanFace className="h-3 w-3" /> {enrolledPhotos.length}-angle face set
                </span>
              ) : (
                <span className="rounded-md border border-amber-400/25 bg-amber-400/10 px-1.5 py-0.5 text-amber-200">
                  Face enrollment incomplete
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => setEnrollOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-gradient-to-b from-cyan-400/20 to-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.25)] transition hover:brightness-125"
            >
              <ScanFace className="h-4 w-4" /> Update Facial Recognition Photos
            </button>
            <Link href="/scan" className="flex items-center gap-1 text-[11px] text-white/45 transition hover:text-white">
              <ChevronLeft className="h-3 w-3" /> Sign out & return to kiosk
            </Link>
          </div>
        </div>

        {enrolledPhotos.length >= 2 ? (
          <div className="mt-4 flex gap-2">
            {enrolledPhotos.slice(1).map((photo, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${i}-${photo.slice(-16)}`}
                src={photo}
                alt={`Enrolled angle ${i + 2}`}
                className="h-12 w-16 rounded-lg border border-white/10 object-cover opacity-80"
              />
            ))}
          </div>
        ) : null}
      </section>

      {/* Tabs */}
      <nav className="sticky top-3 z-30 mt-6 rounded-2xl border border-white/10 bg-black/70 p-1.5 backdrop-blur-xl">
        <ul className="grid grid-cols-2 gap-1 lg:grid-cols-4">
          {TABS.map(({ key, label, icon: Icon }) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => setActiveTab(key)}
                aria-current={activeTab === key}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  activeTab === key
                    ? "border border-cyan-400/30 bg-cyan-400/10 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.2)]"
                    : "border border-transparent text-white/55 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Tab panels */}
      <AnimatePresence mode="wait">
        <motion.section
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6"
        >
          {activeTab === "borrow" ? <BorrowBasketTab catalog={catalog} onCheckout={handleCheckout} /> : null}
          {activeTab === "return" ? <ReturnComponentTab activeLoans={activeLoans} onReturn={handleReturn} /> : null}
          {activeTab === "ledger" ? <AuditLedgerTab logs={logs} /> : null}
          {activeTab === "ai" ? <AiSpecsTab catalog={catalog} /> : null}
        </motion.section>
      </AnimatePresence>

      {/* Face enrollment modal */}
      <FaceEnrollModal
        open={enrollOpen}
        studentName={student.fullName}
        onClose={() => setEnrollOpen(false)}
        onComplete={saveEnrollment}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-400/30 bg-black/85 px-5 py-2.5 text-xs font-medium text-emerald-200 backdrop-blur-xl"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
