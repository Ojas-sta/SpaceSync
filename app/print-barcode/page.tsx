'use client';

/**
 * /print-barcode — ISO/IEC 7810 ID-1 Barcode Print Station.
 *
 * Renders physical 85.60 mm × 53.98 mm kiosk cards (exact ID-1 ratio) per
 * Class IX A student: portrait photo, admission number, dual Code128
 * barcodes (SCH- school + SPSK- SpaceSync) via JSBarcode canvas and an
 * identity QR SVG via qrcode.react. Browser print outputs one card per
 * sheet at true millimetre scale.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import JsBarcode from "jsbarcode";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Printer, ScanBarcode, Users } from "lucide-react";
import type { StudentRecord } from "@/lib/types";
import { loadStudents } from "@/lib/client-store";

function BarcodeCanvas(props: { value: string; ariaLabel: string; height?: number }) {
  const { value, ariaLabel, height = 40 } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!value.trim()) return;
    try {
      JsBarcode(canvas, value, {
        format: "CODE128",
        width: 1.1,
        height,
        displayValue: false,
        background: "#ffffff",
        lineColor: "#0b0b0f",
        margin: 0,
      });
    } catch {
      /* invalid CODE128 payload — leave canvas blank */
    }
  }, [value, height]);

  return <canvas ref={canvasRef} aria-label={ariaLabel} className="block h-auto w-full" />;
}

/* ------------------------------------------------------------------ */
/* ISO/IEC 7810 ID-1 card — 85.60 mm × 53.98 mm                        */
/* ------------------------------------------------------------------ */

const CARD_PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  .id1-print-root, .id1-print-root * { visibility: visible !important; }
  .id1-print-root {
    position: absolute;
    inset: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8mm;
    align-content: flex-start;
    padding: 10mm;
    background: #ffffff;
  }
}
`;

function IdCard({ student }: { student: StudentRecord }) {
  return (
    <article
      className="id1-card relative flex shrink-0 items-stretch gap-[2.5mm] overflow-hidden rounded-[3.18mm] bg-white p-[3mm] text-black shadow-[0_10px_40px_rgba(0,0,0,0.55)]"
      style={{ width: "85.6mm", height: "53.98mm" }}
      aria-label={`ID-1 kiosk card for ${student.fullName}`}
    >
      {/* Photo column */}
      <div className="flex flex-col justify-between" style={{ width: "21mm" }}>
        <div
          className="overflow-hidden rounded-[1.5mm] border border-black/15 bg-neutral-200"
          style={{ height: "27mm", width: "21mm" }}
        >
          {student.facePhotos[0] ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={student.facePhotos[0]}
              alt={`${student.fullName} portrait`}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-lg font-bold text-neutral-400">
              {student.fullName.slice(0, 1)}
            </span>
          )}
        </div>
        <p className="text-center text-[6pt] font-semibold uppercase tracking-wide text-neutral-500">
          Class IX A
        </p>
      </div>

      {/* Identity + barcodes column */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <header className="flex items-start justify-between gap-[2mm]">
          <div className="min-w-0">
            <p className="truncate text-[8.5pt] font-extrabold uppercase leading-tight tracking-tight">
              {student.fullName}
            </p>
            <p className="text-[6.5pt] font-semibold text-neutral-600">
              Admission No {student.studentId}
            </p>
            <p className="text-[5.5pt] text-neutral-500">SpaceSync Autonomous STEM Lab</p>
          </div>
          <div className="shrink-0 rounded-[1mm] bg-white p-[0.6mm] ring-1 ring-black/10">
            <QRCodeSVG value={student.qrCodeData || student.studentId} size={52} level="M" />
          </div>
        </header>

        <div className="space-y-[1mm] rounded-[1.5mm] bg-neutral-50 p-[1.2mm] ring-1 ring-black/10">
          <figure className="flex items-center gap-[1.5mm]">
            <BarcodeCanvas value={student.schoolBarcode} ariaLabel="School barcode" height={30} />
          </figure>
          <figure className="flex items-center gap-[1.5mm]">
            <BarcodeCanvas value={student.spaceSyncBarcode} ariaLabel="SpaceSync barcode" height={30} />
          </figure>
          <figcaption className="flex justify-between text-[5.5pt] font-bold tracking-wider text-neutral-700">
            <span>{student.schoolBarcode}</span>
            <span>{student.spaceSyncBarcode}</span>
          </figcaption>
        </div>

        <footer className="flex items-center justify-between text-[5pt] font-medium uppercase text-neutral-400">
          <span>SCH Code128 · SPSK Code128 · QR ISO 18004</span>
          <span>STEM Kiosk ID</span>
        </footer>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function PrintBarcodePage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [batchMode, setBatchMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const roster = loadStudents();
    setStudents(roster);
    if (roster.length > 0) setSelectedId(roster[0].id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const student = students.find((s) => s.id === selectedId) ?? null;
  const cards = batchMode ? students : student ? [student] : [];

  return (
    <main className="relative mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <style>{CARD_PRINT_CSS}</style>

      <header className="mb-8">
        <Link
          href="/"
          className="mb-2 inline-flex items-center gap-1.5 text-xs text-white/50 transition hover:text-cyan-200"
        >
          ← Kiosk Home
        </Link>
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          <Printer className="h-7 w-7 text-cyan-300" /> ID-1 Barcode Print Station
        </h1>
        <p className="mt-1 text-sm text-white/50">
          ISO/IEC 7810 ID-1 · 85.60 mm × 53.98 mm · Code128 + QR + portrait + admission number
        </p>
      </header>

      {/* Controls ----------------------------------------------------------- */}
      <section className="glass-card mb-6 p-5">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-white/40">
          <Users className="h-3.5 w-3.5" /> Card Queue — Class IX A
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {students.map((rosterStudent) => (
            <button
              key={rosterStudent.id}
              type="button"
              onClick={() => {
                setSelectedId(rosterStudent.id);
                setBatchMode(false);
              }}
              className={`glass-card p-3 text-left transition hover:-translate-y-0.5 ${
                !batchMode && selectedId === rosterStudent.id ? "ring-1 ring-cyan-400/60" : ""
              }`}
            >
              <p className="truncate text-xs font-semibold text-white">{rosterStudent.fullName}</p>
              <p className="text-[11px] text-white/40">{rosterStudent.studentId}</p>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-white/70">
            <input
              type="checkbox"
              checked={batchMode}
              onChange={(event) => setBatchMode(event.target.checked)}
              className="accent-cyan-400"
            />
            Batch mode — print all 6 roster cards
          </label>
          <button
            type="button"
            onClick={() => {
              setToast("Sending card(s) to the printer at true ID-1 millimetre scale…");
              window.setTimeout(() => window.print(), 350);
            }}
            disabled={cards.length === 0}
            className="glow-cyan ml-auto inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-5 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Printer className="h-4 w-4" /> Print {batchMode ? "All Cards" : "Card"}
          </button>
        </div>
      </section>

      {/* Print surface ------------------------------------------------------ */}
      <section className="id1-preview glass-card p-6">
        <p className="mb-4 flex items-center gap-2 text-[11px] uppercase tracking-widest text-white/35">
          <ScanBarcode className="h-3.5 w-3.5" /> Live preview · true physical scale (85.60 × 53.98 mm)
        </p>
        <div className="id1-print-root flex flex-wrap gap-6">
          {cards.map((card) => (
            <IdCard key={card.id} student={card} />
          ))}
        </div>
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          { title: "Code128 (ISO 15417)", body: "SCH- school barcode + SPSK- SpaceSync barcode, GS1-safe ASCII payload." },
          { title: "QR (ISO 18004)", body: "Admission identity payload for offline kiosk fallback scans." },
          { title: "ID-1 Geometry", body: "85.60 × 53.98 mm, 3.18 mm corner radius, portrait + admission number." },
        ].map((spec) => (
          <div key={spec.title} className="glass-card p-4">
            <p className="mb-1 text-xs font-semibold text-cyan-200">{spec.title}</p>
            <p className="text-[11px] leading-relaxed text-white/50">{spec.body}</p>
          </div>
        ))}
      </section>

      {/* Toast --------------------------------------------------------------- */}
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
