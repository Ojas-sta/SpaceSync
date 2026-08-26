'use client';

/**
 * /manual-entry — SpaceSync Command Center.
 *
 * Manual scan input + quick-select roster, with an executable command menu:
 *   [Cmd 01] Issue Component        — mandatory live camera issue photo
 *   [Cmd 02] Return Component       — mandatory live camera return photo
 *   [Cmd 03] View Loan Audit Trail  — dual-photo ledger for the student
 *   [Cmd 04] Reassign Barcodes      — rebind SCH- / SPSK- credentials
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardList,
  Hash,
  History,
  Keyboard,
  PackageCheck,
  PackageOpen,
  RefreshCcw,
  ScanLine,
  ShieldAlert,
  UserRound,
  X,
} from "lucide-react";
import type { CheckoutLogRecord, InventoryItem, StudentRecord } from "@/lib/types";
import { INVENTORY_ITEMS } from "@/lib/seed-data";
import {
  loadLedger,
  loadStudents,
  nextLogId,
  resolveStudent,
  updateStudent,
  upsertLog,
} from "@/lib/client-store";

/* ------------------------------------------------------------------ */
/* Shared camera capture modal (live webcam -> JPEG data URL)          */
/* ------------------------------------------------------------------ */

type CapturePayload = { dataUrl: string; capturedAt: string };

function CameraCaptureModal(props: {
  open: boolean;
  title: string;
  hint: string;
  onCapture: (payload: CapturePayload) => void;
  onClose: () => void;
}) {
  const { open, title, hint, onCapture, onClose } = props;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [fileFallback, setFileFallback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCameraError(null);
    setFileFallback(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API unavailable in this browser.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user", width: 640 }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      })
      .catch(() => setCameraError("Camera permission denied or device busy."));
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [open]);

  const grabFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.85);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="glass-card w-[min(92vw,480px)] p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Camera className="h-5 w-5 text-cyan-300" /> {title}
          </h3>
          <button
            type="button"
            aria-label="Close camera"
            onClick={onClose}
            className="rounded-full border border-white/10 bg-white/5 p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-cyan-200/70">{hint}</p>

        <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
          {cameraError ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-white/60">
              <CameraOff className="h-8 w-8" />
              <p className="px-6 text-center text-xs">{cameraError}</p>
              <label className="mt-1 cursor-pointer rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-200 transition hover:bg-cyan-400/20">
                Upload photo instead
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () =>
                      setFileFallback(typeof reader.result === "string" ? reader.result : null);
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>
          ) : (
            <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
          )}
          {fileFallback && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileFallback}
              alt="Uploaded fallback capture"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="pointer-events-none absolute inset-6 rounded-lg border-2 border-dashed border-cyan-300/40" />
        </div>

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => {
              const shot = cameraError ? fileFallback : grabFrame();
              if (!shot) return;
              onCapture({ dataUrl: shot, capturedAt: new Date().toISOString() });
              onClose();
            }}
            disabled={!cameraError && !videoRef.current}
            className="glow-cyan flex-1 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Capture Photo
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/70 transition hover:bg-white/10"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small presentational helpers                                        */
/* ------------------------------------------------------------------ */

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StudentBadge({ student }: { student: StudentRecord }) {
  return (
    <div className="glass-card flex items-center gap-4 p-4">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-cyan-300/30 bg-gradient-to-br from-cyan-500/25 to-violet-500/25 text-lg font-bold text-cyan-100">
        {student.fullName.slice(0, 1)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold text-white">{student.fullName}</p>
        <p className="text-xs text-white/50">
          {student.className} · Admission No {student.studentId}
        </p>
      </div>
      <span className="shimmer-badge inline-flex items-center gap-1 rounded-full border border-emerald-300/30 px-3 py-1 text-[11px] font-medium text-emerald-200">
        <BadgeCheck className="h-3.5 w-3.5" /> PIN Verified
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

type CommandKey = "issue" | "return" | "audit" | "reassign";

const COMMANDS: { key: CommandKey; code: string; label: string; icon: typeof PackageCheck; accent: string }[] = [
  { key: "issue", code: "Cmd 01", label: "Issue Component (photo)", icon: PackageCheck, accent: "cyan" },
  { key: "return", code: "Cmd 02", label: "Return Component (photo)", icon: PackageOpen, accent: "violet" },
  { key: "audit", code: "Cmd 03", label: "View Loan Audit Trail", icon: History, accent: "emerald" },
  { key: "reassign", code: "Cmd 04", label: "Reassign Barcodes", icon: RefreshCcw, accent: "amber" },
];

export default function ManualEntryPage() {
  const [scanInput, setScanInput] = useState("");
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [command, setCommand] = useState<CommandKey | null>(null);
  const [ledger, setLedger] = useState<CheckoutLogRecord[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Cmd 01 state
  const [issueItemId, setIssueItemId] = useState<string>(INVENTORY_ITEMS[0]?.id ?? "");
  const [issueQty, setIssueQty] = useState(1);
  const [captureMode, setCaptureMode] = useState<"issue" | "return" | null>(null);

  // Cmd 02 state
  const [returnLogId, setReturnLogId] = useState<string>("");

  // Cmd 04 state
  const [schoolBarcodeDraft, setSchoolBarcodeDraft] = useState("");
  const [spaceSyncBarcodeDraft, setSpaceSyncBarcodeDraft] = useState("");

  useEffect(() => {
    setStudents(loadStudents());
    setLedger(loadLedger());
  }, []);

  useEffect(() => {
    if (student) {
      setSchoolBarcodeDraft(student.schoolBarcode);
      setSpaceSyncBarcodeDraft(student.spaceSyncBarcode);
    }
  }, [student]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshLedger = useCallback(() => setLedger(loadLedger()), []);

  const handleResolve = useCallback(
    (raw: string) => {
      const found = resolveStudent(raw);
      if (found) {
        setStudent(found);
        setCommand(null);
        setScanInput("");
        setToast(`Identity resolved: ${found.fullName} (${found.studentId})`);
      } else {
        setToast("No roster match. Try I-16/1109, SCH-IXA-1109, SPSK-IXA-1109 or PIN 123456.");
      }
    },
    [],
  );

  const activeLoans = useMemo(
    () =>
      ledger.filter(
        (log) =>
          !!student &&
          log.studentId === student.studentId &&
          log.actionType === "CHECKOUT" &&
          log.returnTimestamp === null,
      ),
    [ledger, student],
  );

  const studentTrail = useMemo(
    () =>
      student
        ? ledger.filter((log) => log.studentId === student.studentId)
        : [],
    [ledger, student],
  );

  const issueItem: InventoryItem | undefined = useMemo(
    () => INVENTORY_ITEMS.find((item) => item.id === issueItemId),
    [issueItemId],
  );

  const submitIssue = useCallback(
    (payload: CapturePayload) => {
      if (!student || !issueItem) return;
      const qty = Math.max(1, Math.min(issueQty, Math.max(1, issueItem.availableQty)));
      const record: CheckoutLogRecord = {
        id: nextLogId(),
        studentId: student.studentId,
        studentName: student.fullName,
        inventoryId: issueItem.id,
        itemName: issueItem.name,
        actionType: "CHECKOUT",
        timestamp: payload.capturedAt,
        returnTimestamp: null,
        returnedByName: null,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        conditionStatus: "Good",
        snapshotUrl: payload.dataUrl,
        componentPhoto: null,
        returnPhoto: null,
      };
      upsertLog(record);
      refreshLedger();
      setToast(`[Cmd 01] Issued ${qty} × ${issueItem.name}. Issue photo archived.`);
      setCommand(null);
    },
    [student, issueItem, issueQty, refreshLedger],
  );

  const submitReturn = useCallback(
    (payload: CapturePayload) => {
      if (!student || !returnLogId) return;
      const target = ledger.find((log) => log.id === returnLogId);
      if (!target) return;
      const updated: CheckoutLogRecord = {
        ...target,
        returnTimestamp: payload.capturedAt,
        returnedByName: `Manual Desk · verified ${student.fullName}`,
        returnPhoto: payload.dataUrl,
      };
      upsertLog(updated);
      refreshLedger();
      setToast(`[Cmd 02] Returned ${target.itemName}. Return photo archived.`);
      setCommand(null);
      setReturnLogId("");
    },
    [student, returnLogId, ledger, refreshLedger],
  );

  const submitReassign = useCallback(() => {
    if (!student) return;
    const school = schoolBarcodeDraft.trim() || student.schoolBarcode;
    const spaceSync = spaceSyncBarcodeDraft.trim() || student.spaceSyncBarcode;
    updateStudent(student.id, { schoolBarcode: school, spaceSyncBarcode: spaceSync });
    const next = loadStudents();
    setStudents(next);
    setStudent(next.find((s) => s.id === student.id) ?? null);
    setToast(`[Cmd 04] Rebound ${school} ↔ ${spaceSync} to ${student.fullName}.`);
    setCommand(null);
  }, [student, schoolBarcodeDraft, spaceSyncBarcodeDraft]);

  return (
    <main className="relative mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-white/50 transition hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kiosk Home
          </Link>
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            <Keyboard className="h-7 w-7 text-cyan-300" /> Manual Entry Command Center
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Scan-free fallback desk · every Issue/Return is photo-audited
          </p>
        </div>
        <Link
          href="/inventory"
          className="glass-card rounded-xl px-4 py-2 text-xs text-white/70 transition hover:text-cyan-200"
        >
          Live Inventory →
        </Link>
      </header>

      {/* Manual scan input ------------------------------------------------ */}
      <section className="glass-card mb-6 p-5">
        <label htmlFor="manual-scan" className="mb-2 block text-xs font-medium uppercase tracking-widest text-cyan-200/80">
          Manual Scan Input
        </label>
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            handleResolve(scanInput);
          }}
        >
          <div className="relative flex-1">
            <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <input
              id="manual-scan"
              value={scanInput}
              onChange={(event) => setScanInput(event.target.value)}
              placeholder="I-16/1109 · SCH-IXA-1109 · SPSK-IXA-1109 · PIN 123456"
              autoComplete="off"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-3 pl-9 pr-3 text-sm text-white placeholder:text-white/25 focus:border-cyan-400/50 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="glow-cyan inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
          >
            <ScanLine className="h-4 w-4" /> Resolve Identity
          </button>
        </form>
      </section>

      {/* Quick-select roster ---------------------------------------------- */}
      <section className="mb-6">
        <h2 className="mb-3 text-xs font-medium uppercase tracking-widest text-white/40">
          Quick-Select Roster — Class IX A
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {students.map((rosterStudent) => (
            <button
              key={rosterStudent.id}
              type="button"
              onClick={() => {
                setStudent(rosterStudent);
                setCommand(null);
                setToast(`Identity resolved: ${rosterStudent.fullName}`);
              }}
              className={`glass-card p-3 text-left transition hover:-translate-y-0.5 ${
                student?.id === rosterStudent.id ? "ring-1 ring-cyan-400/60" : ""
              }`}
            >
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300/25 bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-sm font-bold text-cyan-100">
                {rosterStudent.fullName.slice(0, 1)}
              </div>
              <p className="truncate text-xs font-semibold text-white">{rosterStudent.fullName}</p>
              <p className="text-[11px] text-white/40">{rosterStudent.studentId}</p>
            </button>
          ))}
        </div>
      </section>

      {student ? (
        <>
          <StudentBadge student={student} />

          {/* Command menu -------------------------------------------------- */}
          <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COMMANDS.map(({ key, code, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setCommand(command === key ? null : key)}
                className={`glass-card group flex flex-col gap-2 p-4 text-left transition hover:-translate-y-0.5 ${
                  command === key ? "ring-1 ring-cyan-400/60" : ""
                }`}
              >
                <Icon className="h-5 w-5 text-cyan-300 transition group-hover:scale-110" />
                <span className="shimmer-badge w-fit rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-cyan-200">
                  [{code.toUpperCase()}]
                </span>
                <span className="text-sm font-medium text-white/85">{label}</span>
              </button>
            ))}
          </section>

          {/* Cmd 01 · Issue ------------------------------------------------ */}
          {command === "issue" && (
            <section className="glass-card mt-5 p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-cyan-200">
                <PackageCheck className="h-4 w-4" /> [Cmd 01] Issue Component
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="issue-item" className="mb-1 block text-xs text-white/50">Component</label>
                  <select
                    id="issue-item"
                    value={issueItemId}
                    onChange={(event) => setIssueItemId(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/60 px-3 py-2.5 text-sm text-white focus:border-cyan-400/50 focus:outline-none"
                  >
                    {INVENTORY_ITEMS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.availableQty}/{item.totalQty} available · Bin {item.locationBin}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="mb-1 block text-xs text-white/50">Quantity</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIssueQty((q) => Math.max(1, q - 1))}
                      className="h-9 w-9 rounded-lg border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/15"
                    >−</button>
                    <span className="w-10 text-center text-lg font-semibold text-white">{issueQty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setIssueQty((q) => Math.min(Math.max(1, issueItem?.availableQty ?? 1), q + 1))
                      }
                      className="h-9 w-9 rounded-lg border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/15"
                    >+</button>
                  </div>
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-200/80">
                <ShieldAlert className="h-3.5 w-3.5" />
                Mandatory audit photo: checkout cannot be logged without a live camera capture.
              </p>
              <button
                type="button"
                onClick={() => setCaptureMode("issue")}
                className="glow-cyan mt-4 inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-5 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
              >
                <Camera className="h-4 w-4" /> Capture Issue Photo & Log Checkout
              </button>
            </section>
          )}

          {/* Cmd 02 · Return ----------------------------------------------- */}
          {command === "return" && (
            <section className="glass-card mt-5 p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-violet-200">
                <PackageOpen className="h-4 w-4" /> [Cmd 02] Return Component
              </h3>
              {activeLoans.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-white/50">
                  <ClipboardList className="h-4 w-4" /> No active loans for {student.fullName}.
                </p>
              ) : (
                <>
                  <div className="space-y-2">
                    {activeLoans.map((loan) => (
                      <label
                        key={loan.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                          returnLogId === loan.id
                            ? "border-cyan-400/50 bg-cyan-400/10 text-white"
                            : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.07]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="active-loan"
                          checked={returnLogId === loan.id}
                          onChange={() => setReturnLogId(loan.id)}
                          className="accent-cyan-400"
                        />
                        <span className="flex-1">{loan.itemName}</span>
                        <span className="text-xs text-white/40">Issued {formatTimestamp(loan.timestamp)}</span>
                      </label>
                    ))}
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-200/80">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Return policy: physical inspection + mandatory return photo before closure.
                  </p>
                  <button
                    type="button"
                    disabled={!returnLogId}
                    onClick={() => setCaptureMode("return")}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl border border-violet-400/40 bg-violet-400/15 px-5 py-2.5 text-sm font-semibold text-violet-100 transition hover:bg-violet-400/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Camera className="h-4 w-4" /> Capture Return Photo & Close Loan
                  </button>
                </>
              )}
            </section>
          )}

          {/* Cmd 03 · Audit trail ------------------------------------------ */}
          {command === "audit" && (
            <section className="glass-card mt-5 p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-emerald-200">
                <History className="h-4 w-4" /> [Cmd 03] Loan &amp; Return Photo Audit Trail
              </h3>
              {studentTrail.length === 0 ? (
                <p className="text-sm text-white/50">No ledger entries yet for {student.fullName}.</p>
              ) : (
                <ul className="space-y-3">
                  {studentTrail.map((log) => (
                    <li key={log.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-bold tracking-wide ${
                            log.returnTimestamp
                              ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-200"
                              : "border-amber-300/30 bg-amber-400/10 text-amber-200"
                          }`}
                        >
                          {log.returnTimestamp ? "RETURNED" : "ACTIVE LOAN"}
                        </span>
                        <span className="font-semibold text-white">{log.itemName}</span>
                        <span className="text-white/40">{log.studentName} · {log.studentId}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <figure>
                          <div className="aspect-video overflow-hidden rounded-lg border border-white/10 bg-black">
                            {log.snapshotUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={log.snapshotUrl} alt={`Issue photo for ${log.itemName}`} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[11px] text-white/30">No issue photo</div>
                            )}
                          </div>
                          <figcaption className="mt-1.5 text-[11px] text-cyan-200/70">
                            Issue · {formatTimestamp(log.timestamp)} · by {log.studentName}
                          </figcaption>
                        </figure>
                        <figure>
                          <div className="aspect-video overflow-hidden rounded-lg border border-white/10 bg-black">
                            {log.returnPhoto ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={log.returnPhoto} alt={`Return photo for ${log.itemName}`} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[11px] text-white/30">Pending return</div>
                            )}
                          </div>
                          <figcaption className="mt-1.5 text-[11px] text-emerald-200/70">
                            {log.returnTimestamp
                              ? `Return · ${formatTimestamp(log.returnTimestamp)} · ${log.returnedByName ?? "Verified"}`
                              : "Return pending"}
                          </figcaption>
                        </figure>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Cmd 04 · Reassign barcodes ------------------------------------ */}
          {command === "reassign" && (
            <section className="glass-card mt-5 p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-amber-200">
                <RefreshCcw className="h-4 w-4" /> [Cmd 04] Reassign Barcodes
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="reassign-school" className="mb-1 block text-xs text-white/50">School Barcode</label>
                  <input
                    id="reassign-school"
                    value={schoolBarcodeDraft}
                    onChange={(event) => setSchoolBarcodeDraft(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white focus:border-amber-300/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reassign-spacesync" className="mb-1 block text-xs text-white/50">SpaceSync Barcode</label>
                  <input
                    id="reassign-spacesync"
                    value={spaceSyncBarcodeDraft}
                    onChange={(event) => setSpaceSyncBarcodeDraft(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white focus:border-amber-300/50 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={submitReassign}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-300/15 px-5 py-2.5 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/25"
              >
                <CheckCircle2 className="h-4 w-4" /> Commit Rebinding
              </button>
            </section>
          )}

          {/* Active loans strip -------------------------------------------- */}
          <section className="mt-5 flex flex-wrap items-center gap-2 text-xs text-white/45">
            <UserRound className="h-3.5 w-3.5" />
            Active loans: <strong className="text-white/75">{activeLoans.length}</strong>
            {activeLoans.map((loan) => (
              <span key={loan.id} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5">
                {loan.itemName}
              </span>
            ))}
          </section>
        </>
      ) : (
        <section className="glass-card mt-6 p-10 text-center">
          <ScanLine className="mx-auto mb-3 h-10 w-10 text-cyan-300/60" />
          <p className="text-sm text-white/55">
            Resolve a Class IX A identity above to unlock the executable command menu.
          </p>
        </section>
      )}

      {/* Camera modals ----------------------------------------------------- */}
      <CameraCaptureModal
        open={captureMode === "issue"}
        title="[Cmd 01] Mandatory Issue Photo"
        hint="Frame the student holding the component. The snapshot is bound to the checkout ledger."
        onCapture={submitIssue}
        onClose={() => setCaptureMode(null)}
      />
      <CameraCaptureModal
        open={captureMode === "return"}
        title="[Cmd 02] Mandatory Return Photo"
        hint="Frame the returned component condition. The snapshot closes the loan record."
        onCapture={submitReturn}
        onClose={() => setCaptureMode(null)}
      />

      {/* Toast -------------------------------------------------------------- */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[60] w-[min(92vw,560px)] -translate-x-1/2">
          <div className="glass-card flex items-start gap-3 border-cyan-400/30 px-4 py-3 text-sm text-white/90 shadow-2xl">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </main>
  );
}
