"use client";

/**
 * /admin — SpaceSync Teacher Command Portal (PIN 8888 gated)
 * Tabs: Master Photo Audit Stream · Facial Recognition Re-Setup · Catalog Controls
 * Pitch Black OLED Glassmorphism design system.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardList,
  History,
  Lock,
  PackagePlus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { CHECKOUT_LOGS, INVENTORY_ITEMS, STUDENTS } from "@/lib/seed-data";
import type { CheckoutLogRecord, InventoryItem, StudentRecord } from "@/lib/types";

const ADMIN_PIN = "8888";
const PIN_LENGTH = 4;

type AdminTab = "audit" | "faces" | "catalog";

const CATEGORIES = ["Microcontroller", "Sensor", "Actuator", "Power"] as const;

const ANGLES = ["Front", "Left 30°", "Right 30°"] as const;

/* ---------- deep-clone helpers (local-state store mirror) ---------- */
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export default function AdminPage() {
  /* ---- PIN gate ---- */
  const [unlocked, setUnlocked] = useState(false);
  const [pinBuffer, setPinBuffer] = useState("");
  const [pinError, setPinError] = useState(false);

  const submitPin = useCallback((candidate: string) => {
    if (candidate === ADMIN_PIN) {
      setUnlocked(true);
      setPinError(false);
      setPinBuffer("");
    } else {
      setPinError(true);
      setPinBuffer("");
      window.setTimeout(() => setPinError(false), 1200);
    }
  }, []);

  const pressDigit = useCallback(
    (d: string) => {
      setPinError(false);
      setPinBuffer((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = prev + d;
        if (next.length === PIN_LENGTH) window.setTimeout(() => submitPin(next), 180);
        return next;
      });
    },
    [submitPin]
  );

  useEffect(() => {
    if (unlocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) pressDigit(e.key);
      else if (e.key === "Backspace") setPinBuffer((p) => p.slice(0, -1));
      else if (e.key === "Escape") setPinBuffer("");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unlocked, pressDigit]);

  /* ---- data mirrors ---- */
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [logs, setLogs] = useState<CheckoutLogRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [activeTab, setActiveTab] = useState<AdminTab>("audit");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    setItems(clone(INVENTORY_ITEMS));
    setLogs(clone(CHECKOUT_LOGS));
    setStudents(clone(STUDENTS));
  }, []);

  /* ---- facial re-setup modal state ---- */
  const [resetStudent, setResetStudent] = useState<StudentRecord | null>(null);

  /* ---- add component modal ---- */
  const [showAddModal, setShowAddModal] = useState(false);

  const stats = useMemo(() => {
    const totalUnits = items.reduce((a, i) => a + i.totalQty, 0);
    const availableUnits = items.reduce((a, i) => a + Math.max(0, i.availableQty), 0);
    return {
      checkouts: logs.filter((l) => l.actionType === "CHECKOUT").length,
      returns: logs.filter((l) => l.returnTimestamp !== null).length,
      activeLoans: Math.max(0, totalUnits - availableUnits),
      skus: items.length,
    };
  }, [items, logs]);

  if (!unlocked) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-black text-white antialiased">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              "radial-gradient(800px 460px at 50% -10%, rgba(139,92,246,0.12), transparent 60%), radial-gradient(600px 380px at 80% 110%, rgba(6,182,212,0.08), transparent 60%)",
          }}
        />
        <section className="glass-card relative z-10 w-full max-w-sm rounded-[2rem] p-10 text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/10">
            <Lock className="h-7 w-7 text-violet-300" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Teacher Command Portal</h1>
          <p className="mt-2 text-sm text-white/45">Enter administrator PIN to continue</p>

          {/* pin dots */}
          <div className={`mt-8 flex justify-center gap-4 ${pinError ? "animate-pulse" : ""}`}>
            {Array.from({ length: PIN_LENGTH }).map((_, i) => (
              <span
                key={i}
                className="flex h-12 w-12 items-center justify-center rounded-2xl border text-2xl font-semibold backdrop-blur-xl transition"
                style={{
                  borderColor: pinError ? "rgba(248,113,113,0.5)" : pinBuffer.length > i ? "rgba(6,182,212,0.55)" : "rgba(255,255,255,0.09)",
                  background: pinBuffer.length > i ? "rgba(6,182,212,0.10)" : "rgba(255,255,255,0.04)",
                  color: pinError ? "#f87171" : "#67e8f9",
                }}
              >
                {pinBuffer[i] ? "•" : ""}
              </span>
            ))}
          </div>

          <p className="mt-3 h-5 text-xs">
            {pinError ? <span className="text-red-400">Incorrect PIN — access denied</span> : null}
          </p>

          {/* keypad */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <KeypadKey key={d} label={d} onClick={() => pressDigit(d)} />
            ))}
            <KeypadKey icon={<Trash2 className="h-5 w-5" />} label="" onClick={() => setPinBuffer("")} />
            <KeypadKey label="0" onClick={() => pressDigit("0")} />
            <KeypadKey label="⌫" onClick={() => setPinBuffer((p) => p.slice(0, -1))} />
          </div>

          <Link href="/" className="mt-8 inline-block text-xs text-white/40 transition hover:text-cyan-300">
            ← Return to kiosk home
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen bg-black text-white antialiased">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(900px 480px at 15% -10%, rgba(6,182,212,0.10), transparent 60%), radial-gradient(760px 420px at 90% 110%, rgba(139,92,246,0.10), transparent 60%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8">
        {/* header */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 backdrop-blur-xl transition hover:border-cyan-300/40 hover:bg-white/10"
              aria-label="Back to landing"
            >
              <ArrowLeft className="h-5 w-5 text-white/80" />
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-emerald-300" />
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Admin Portal</h1>
                <span className="shimmer-badge rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                  PIN Verified
                </span>
              </div>
              <p className="mt-1 text-sm text-white/50">
                SpaceSync Teacher Command Center · Class IX A STEM Lab
              </p>
            </div>
          </div>

          <button
            onClick={() => setUnlocked(false)}
            className="rounded-full border border-red-400/25 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-200 backdrop-blur-xl transition hover:border-red-400/50 hover:bg-red-500/20"
          >
            Lock Portal
          </button>
        </header>

        {/* quick stats */}
        <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MiniStat label="Checkout Events" value={stats.checkouts} />
          <MiniStat label="Verified Returns" value={stats.returns} />
          <MiniStat label="Active Loans" value={stats.activeLoans} />
          <MiniStat label="Catalog SKUs" value={stats.skus} />
        </section>

        {/* tabs */}
        <nav className="mb-6 flex flex-wrap gap-3">
          <TabButton active={activeTab === "audit"} onClick={() => setActiveTab("audit")} icon={<History className="h-4 w-4" />}>
            Master Audit Stream
          </TabButton>
          <TabButton active={activeTab === "faces"} onClick={() => setActiveTab("faces")} icon={<UserRound className="h-4 w-4" />}>
            Facial Recognition Reset
          </TabButton>
          <TabButton active={activeTab === "catalog"} onClick={() => setActiveTab("catalog")} icon={<ClipboardList className="h-4 w-4" />}>
            Catalog Inventory Controls
          </TabButton>
        </nav>

        {/* ================= TAB 1: MASTER AUDIT STREAM ================= */}
        {activeTab === "audit" && (
          <section className="space-y-4">
            <NoticeStrip tone="cyan">
              Every issue and return in this stream is photo-verified. Issue photos are captured at the kiosk before checkout;
              return photos are captured at verification time.
            </NoticeStrip>

            {logs.length === 0 ? (
              <EmptyState message="No audit events recorded yet." />
            ) : (
              <div className="space-y-4">
                {[...logs]
                  .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
                  .map((log) => (
                    <article key={log.id} className="glass-card rounded-3xl p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                              log.actionType === "CHECKOUT"
                                ? "border border-cyan-300/40 bg-cyan-400/10 text-cyan-200"
                                : "border border-emerald-300/40 bg-emerald-400/10 text-emerald-200"
                            }`}
                          >
                            {log.actionType}
                          </span>
                          <div>
                            <h3 className="text-sm font-semibold text-white/95">{log.itemName}</h3>
                            <p className="text-xs text-white/45">
                              {log.studentName} · Condition: {log.conditionStatus}
                            </p>
                          </div>
                        </div>
                        <time className="font-mono text-xs text-white/40">{log.timestamp}</time>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <PhotoSlot title="Issue Photo" caption={`Issued By ${log.studentName} · ${log.timestamp}`} src={log.snapshotUrl} />
                        <PhotoSlot
                          title="Return Photo"
                          caption={
                            log.returnTimestamp && log.returnedByName
                              ? `Returned By ${log.returnedByName} · ${log.returnTimestamp}`
                              : "Awaiting return — loan still open"
                          }
                          src={log.returnPhoto}
                        />
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Ledger Record</p>
                          <dl className="mt-3 space-y-2 text-xs">
                            <Row k="Due Date" v={log.dueDate} />
                            <Row k="Return Time" v={log.returnTimestamp ?? "—"} />
                            <Row k="Verified By" v={log.returnedByName ?? "—"} />
                            <Row k="Component Photo" v={log.componentPhoto ? "Captured" : "—"} />
                          </dl>
                        </div>
                      </div>
                    </article>
                  ))}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 2: FACIAL RECOGNITION RESET ================= */}
        {activeTab === "faces" && (
          <section className="space-y-4">
            <NoticeStrip tone="violet">
              Reset &amp; re-setup clears a student&apos;s stored face template. The student must then re-enroll three angles
              (Front, Left 30°, Right 30°) before face-scan login works again.
            </NoticeStrip>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {students.map((s) => (
                <article key={s.id} className="glass-card rounded-3xl p-6">
                  <div className="flex items-center gap-4">
                    {s.avatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={s.avatarUrl} alt={s.fullName} className="h-14 w-14 rounded-full border border-white/15 object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/5">
                        <UserRound className="h-6 w-6 text-white/50" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">{s.fullName}</h3>
                      <p className="text-xs text-white/45">
                        {s.studentId} · {s.className}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs">
                    <Row k="Face Template" v={`${s.facePhotos.length} angle${s.facePhotos.length === 1 ? "" : "s"} enrolled`} />
                    <Row k="Registered At" v={s.faceRegisteredAt || "—"} />
                    <Row k="School Barcode" v={s.schoolBarcode} mono />
                    <Row k="SpaceSync ID" v={s.spaceSyncBarcode} mono />
                  </div>

                  <button
                    onClick={() => setResetStudent(s)}
                    className="glow-cyan mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/35 bg-cyan-400/10 py-2.5 text-sm font-medium text-cyan-200 transition hover:bg-cyan-400/20"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset &amp; Re-Setup Face Data
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ================= TAB 3: CATALOG CONTROLS ================= */}
        {activeTab === "catalog" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 rounded-full border border-emerald-300/35 bg-emerald-400/10 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/20"
              >
                <Plus className="h-4 w-4" /> Add New Component
              </button>
              <button
                onClick={() => {
                  setItems(clone(INVENTORY_ITEMS));
                  showToast("Emergency reset complete — catalog restored to seed baseline.");
                }}
                className="flex items-center gap-2 rounded-full border border-red-400/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-200 transition hover:border-red-400/60 hover:bg-red-500/20"
              >
                <RotateCcw className="h-4 w-4" /> Emergency Reset Catalog
              </button>
              <button
                onClick={() => {
                  setItems((prev) => prev.map((it) => ({ ...it, availableQty: it.totalQty })));
                  showToast("Active checkouts cleared — all units returned to shelves.");
                }}
                className="flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:border-amber-300/60 hover:bg-amber-400/20"
              >
                <Trash2 className="h-4 w-4" /> Clear Active Checkouts
              </button>
            </div>

            <div className="glass-card overflow-hidden rounded-3xl">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-widest text-white/40">
                    <th className="px-6 py-4 font-bold">Component</th>
                    <th className="px-4 py-4 font-bold">Category</th>
                    <th className="px-4 py-4 font-bold">Bin</th>
                    <th className="px-4 py-4 text-center font-bold">Stock</th>
                    <th className="px-6 py-4 text-right font-bold">Restock / Adjust</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id} className="border-b border-white/5 transition last:border-0 hover:bg-white/[0.03]">
                      <td className="px-6 py-4">
                        <p className="font-medium text-white/95">{it.name}</p>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-white/35">{it.sku}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className="shimmer-badge rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest">
                          {it.category}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-white/55">{it.locationBin}</td>
                      <td className="px-4 py-4 text-center">
                        <span className="tabular-nums font-semibold text-cyan-200">
                          {it.availableQty}
                        </span>
                        <span className="text-white/35"> / {it.totalQty}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <StepButton label="-1" tone="red" disabled={it.availableQty <= 0} onClick={() => adjustStock(it.id, -1)} />
                          <StepButton label="+1" tone="green" disabled={it.availableQty >= it.totalQty} onClick={() => adjustStock(it.id, +1)} />
                          <StepButton label="+5 Restock" tone="cyan" onClick={() => adjustStock(it.id, +5, true)} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* toast */}
      {toast && (
        <div className="fixed bottom-8 left-1/2 z-[60] -translate-x-1/2">
          <div className="glass-card glow-cyan flex items-center gap-3 rounded-full px-6 py-3 text-sm text-cyan-100">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            {toast}
          </div>
        </div>
      )}

      {/* facial reset modal */}
      {resetStudent && (
        <FaceResetModal
          student={resetStudent}
          onClose={() => setResetStudent(null)}
          onComplete={(photos) => {
            setStudents((prev) =>
              prev.map((s) =>
                s.id === resetStudent.id
                  ? {
                      ...s,
                      facePhotos: photos,
                      faceRegisteredAt: new Date().toISOString(),
                    }
                  : s
              )
            );
            setResetStudent(null);
            showToast(`Facial recognition re-enrolled for ${resetStudent.fullName}.`);
          }}
        />
      )}

      {/* add component modal */}
      {showAddModal && (
        <AddComponentModal
          onClose={() => setShowAddModal(false)}
          onAdd={(item) => {
            setItems((prev) => [...prev, item]);
            setShowAddModal(false);
            showToast(`Added "${item.name}" (${item.totalQty} units) to catalog.`);
          }}
          nextId={`inv-${Date.now()}`}
        />
      )}
    </main>
  );

  /* ---- stock mutation helper (local mirror; SSE broadcast handled by store layer) ---- */
  function adjustStock(id: string, delta: number, allowOverTotal = false) {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        if (delta > 0 && allowOverTotal) {
          // Restock (+5): grow capacity and availability together.
          return { ...it, totalQty: it.totalQty + delta, availableQty: Math.min(it.availableQty + delta, it.totalQty + delta) };
        }
        if (delta > 0) {
          // +1: return one unit to the shelf (cannot exceed capacity).
          return { ...it, availableQty: Math.min(it.availableQty + delta, it.totalQty) };
        }
        // -1: check out one unit.
        return { ...it, availableQty: Math.max(0, it.availableQty + delta) };
      })
    );
    const item = items.find((i) => i.id === id);
    if (item) showToast(`${delta > 0 ? "+" : ""}${delta} ${item.name}${Math.abs(delta) > 1 ? " units" : " unit"}`);
  }
}

/* ============================================================
   Sub-components
   ============================================================ */

function KeypadKey({ label, onClick, icon }: { label: string; onClick: () => void; icon?: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="flex h-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-lg font-medium text-white/85 backdrop-blur-xl transition hover:border-cyan-300/40 hover:bg-cyan-400/10 active:scale-95"
    >
      {icon ?? label}
    </button>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass-card rounded-2xl p-5">
      <p className="text-xs font-medium uppercase tracking-widest text-white/45">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium backdrop-blur-xl transition ${
        active
          ? "border-cyan-300/50 bg-cyan-400/15 text-cyan-200 glow-cyan"
          : "border-white/10 bg-white/5 text-white/55 hover:border-white/25 hover:text-white/90"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function NoticeStrip({ tone, children }: { tone: "cyan" | "violet"; children: ReactNode }) {
  const styles =
    tone === "cyan"
      ? "border-cyan-300/20 bg-cyan-400/5 text-cyan-100/90"
      : "border-violet-400/20 bg-violet-500/5 text-violet-100/90";
  return (
    <div className={`flex items-start gap-3 rounded-2xl border p-4 text-sm backdrop-blur-xl ${styles}`}>{children}</div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="glass-card rounded-3xl p-16 text-center text-white/50">
      <History className="mx-auto mb-4 h-10 w-10 text-white/25" />
      {message}
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-white/40">{k}</dt>
      <dd className={`text-right text-white/80 ${mono ? "font-mono text-[11px]" : ""}`}>{v}</dd>
    </div>
  );
}

function PhotoSlot({ title, caption, src }: { title: string; caption: string; src: string | null }) {
  const [zoom, setZoom] = useState(false);
  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur-xl">
      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">{title}</p>
      <div className="mt-3 flex h-32 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
        {src ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={title}
              className="h-full w-full cursor-zoom-in object-cover transition duration-500 hover:scale-105"
              onClick={() => setZoom(true)}
            />
            {zoom && (
              <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-8" onClick={() => setZoom(false)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={title} className="max-h-[86vh] max-w-full rounded-2xl border border-white/15 object-contain" />
              </div>
            )}
          </>
        ) : (
          <CameraOff className="h-8 w-8 text-white/20" />
        )}
      </div>
      <p className="mt-2 text-[11px] leading-snug text-white/45">{caption}</p>
    </div>
  );
}

function StepButton({
  label,
  tone,
  disabled,
  onClick,
}: {
  label: string;
  tone: "red" | "green" | "cyan";
  disabled?: boolean;
  onClick: () => void;
}) {
  const tones: Record<string, string> = {
    red: "border-red-400/30 bg-red-500/10 text-red-200 hover:bg-red-500/20",
    green: "border-emerald-300/30 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/20",
    cyan: "border-cyan-300/30 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20",
  };
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums transition disabled:cursor-not-allowed disabled:opacity-30 ${tones[tone]}`}
    >
      {label}
    </button>
  );
}

/* ---------- Face Reset Modal (live camera, 3 angles) ---------- */

function FaceResetModal({
  student,
  onClose,
  onComplete,
}: {
  student: StudentRecord;
  onClose: () => void;
  onComplete: (photos: string[]) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camReady, setCamReady] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [shots, setShots] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    const startCam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCamReady(true);
      } catch {
        setCamError("Camera unavailable — grant webcam permission or connect a kiosk camera.");
      }
    };
    void startCam();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const capture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    setShots((prev) => [...prev, canvas.toDataURL("image/jpeg", 0.82)]);
    if (step < ANGLES.length - 1) setStep(step + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="glass-card w-full max-w-lg rounded-3xl p-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">Re-Setup Facial Recognition</h2>
            <p className="mt-1 text-sm text-white/50">
              {student.fullName} · capture angle {step + 1} of {ANGLES.length}:{" "}
              <span className="font-semibold text-cyan-300">{ANGLES[step]}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 transition hover:border-red-400/40"
            aria-label="Close"
          >
            <X className="h-4 w-4 text-white/70" />
          </button>
        </div>

        <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
          <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
          {/* reticle overlay */}
          <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-44 w-36 rounded-[45%] border-2 border-dashed border-cyan-300/60 shadow-[0_0_28px_rgba(6,182,212,0.35)]" />
          </div>
          {!camReady && !camError && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-sm text-white/60">
              Starting camera…
            </div>
          )}
          {camError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 p-6 text-center text-sm text-red-300">
              <CameraOff className="h-7 w-7" />
              {camError}
            </div>
          )}
        </div>

        {/* progress dots */}
        <div className="mt-4 flex justify-center gap-3">
          {ANGLES.map((a, i) => (
            <div key={a} className="flex flex-col items-center gap-1">
              <div
                className="h-2.5 w-2.5 rounded-full transition"
                style={{
                  background: i < shots.length ? "rgba(16,185,129,0.9)" : i === step ? "rgba(6,182,212,0.9)" : "rgba(255,255,255,0.15)",
                  boxShadow: i === step ? "0 0 10px rgba(6,182,212,0.7)" : undefined,
                }}
              />
              <span className="text-[10px] text-white/40">{a}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          {shots.length > 0 && step === ANGLES.length - 1 ? (
            <button
              onClick={() => onComplete(shots)}
              className="glow-cyan flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-400/15 py-3 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/25"
            >
              <PackagePlus className="h-4 w-4" /> Commit New Face Template ({shots.length} angles)
            </button>
          ) : (
            <button
              onClick={capture}
              disabled={!camReady || camError !== null}
              className="glow-cyan flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-400/10 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Camera className="h-4 w-4" /> Capture {ANGLES[step]}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Add Component Modal ---------- */

type NewComponentDraft = {
  name: string;
  sku: string;
  category: (typeof CATEGORIES)[number];
  totalQty: string;
  operatingVoltage: string;
  locationBin: string;
  pinoutSummary: string;
  handlingNotes: string;
  datasheetUrl: string;
  imageUrl: string;
};

function AddComponentModal({
  onClose,
  onAdd,
  nextId,
}: {
  onClose: () => void;
  onAdd: (item: InventoryItem) => void;
  nextId: string;
}) {
  const [draft, setDraft] = useState<NewComponentDraft>({
    name: "",
    sku: "",
    category: "Microcontroller",
    totalQty: "5",
    operatingVoltage: "",
    locationBin: "",
    pinoutSummary: "",
    handlingNotes: "",
    datasheetUrl: "",
    imageUrl: "",
  });
  const valid = draft.name.trim().length > 0 && draft.sku.trim().length > 0;

  const set = <K extends keyof NewComponentDraft>(k: K, v: NewComponentDraft[K]) =>
    setDraft((prev) => ({ ...prev, [k]: v }));

  const submit = () => {
    if (!valid) return;
    const qty = Math.max(1, parseInt(draft.totalQty, 10) || 1);
    onAdd({
      id: nextId,
      sku: draft.sku.trim(),
      name: draft.name.trim(),
      category: draft.category,
      totalQty: qty,
      availableQty: qty,
      locationBin: draft.locationBin.trim() || "BIN-A1",
      operatingVoltage: draft.operatingVoltage.trim() || "—",
      pinoutSummary: draft.pinoutSummary.trim() || "Pinout pending documentation.",
      handlingNotes: draft.handlingNotes.trim() || "Standard ESD-safe handling.",
      datasheetUrl: draft.datasheetUrl.trim(),
      imageUrl: draft.imageUrl.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="glass-card max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl p-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10">
              <PackagePlus className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Add New Component</h2>
              <p className="text-xs text-white/45">Register hardware into the Class IX A vault</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 transition hover:border-red-400/40"
            aria-label="Close"
          >
            <X className="h-4 w-4 text-white/70" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Component Name *" value={draft.name} onChange={(v) => set("name", v)} placeholder="e.g. L298N Motor Driver" span />
          <Field label="SKU *" value={draft.sku} onChange={(v) => set("sku", v)} placeholder="SPSK-HW-0006" mono />
          <SelectField label="Category" value={draft.category} onChange={(v) => set("category", v as NewComponentDraft["category"])} options={[...CATEGORIES]} />
          <Field label="Initial Quantity" value={draft.totalQty} onChange={(v) => set("totalQty", v)} placeholder="5" mono />
          <Field label="Operating Voltage" value={draft.operatingVoltage} onChange={(v) => set("operatingVoltage", v)} placeholder="5V DC" />
          <Field label="Location Bin" value={draft.locationBin} onChange={(v) => set("locationBin", v)} placeholder="BIN-C3" mono />
          <AreaField label="Pinout Summary" value={draft.pinoutSummary} onChange={(v) => set("pinoutSummary", v)} placeholder="VCC · GND · IN1..IN4 ..." span />
          <AreaField label="Handling Notes" value={draft.handlingNotes} onChange={(v) => set("handlingNotes", v)} placeholder="ESD precautions, storage guidance..." span />
          <Field label="Datasheet URL" value={draft.datasheetUrl} onChange={(v) => set("datasheetUrl", v)} placeholder="https://..." span />
          <Field label="Image URL" value={draft.imageUrl} onChange={(v) => set("imageUrl", v)} placeholder="https://... (optional)" span />
        </div>

        <div className="mt-7 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!valid}
            className="flex-1 rounded-xl border border-emerald-300/40 bg-emerald-400/15 py-3 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Register Component
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  mono,
  span,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
  span?: boolean;
}) {
  return (
    <label className={`block ${span ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-white/45">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-white/25 outline-none backdrop-blur-xl transition focus:border-cyan-300/50 ${mono ? "font-mono" : ""}`}
      />
    </label>
  );
}

function AreaField({
  label,
  value,
  onChange,
  placeholder,
  span,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  span?: boolean;
}) {
  return (
    <label className={`block ${span ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-white/45">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className="w-full resize-none rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-white/25 outline-none backdrop-blur-xl transition focus:border-cyan-300/50"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-white/45">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white outline-none backdrop-blur-xl transition focus:border-cyan-300/50"
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-neutral-900">
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
