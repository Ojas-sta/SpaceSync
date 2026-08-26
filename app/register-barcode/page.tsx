'use client';

/**
 * /register-barcode — Dual Barcode Registration.
 *
 * Student selector → link SCH- (school) and SPSK- (SpaceSync) Code128
 * barcodes rendered live via JSBarcode on canvas + QR SVG via qrcode.react,
 * plus a camera card capturing the 3-angle facial enrollment set
 * (Front / Left 30° / Right 30°).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import JsBarcode from "jsbarcode";
import { QRCodeSVG } from "qrcode.react";
import {
  BadgeCheck,
  Camera,
  CheckCircle2,
  Contact,
  Link2,
  QrCode,
  RotateCcw,
  ScanBarcode,
  UserRound,
} from "lucide-react";
import type { StudentRecord } from "@/lib/types";
import { loadStudents, updateStudent } from "@/lib/client-store";

/* ------------------------------------------------------------------ */
/* Code128 canvas                                                      */
/* ------------------------------------------------------------------ */

function BarcodeCanvas(props: { value: string; ariaLabel: string; height?: number }) {
  const { value, ariaLabel, height = 64 } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!value.trim()) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    try {
      JsBarcode(canvas, value, {
        format: "CODE128",
        width: 1.6,
        height,
        displayValue: true,
        fontSize: 13,
        fontOptions: "bold",
        background: "#ffffff",
        lineColor: "#0b0b0f",
        margin: 8,
      });
    } catch {
      /* invalid CODE128 payload — leave canvas blank */
    }
  }, [value, height]);

  return <canvas ref={canvasRef} aria-label={ariaLabel} className="w-full rounded-lg" />;
}

/* ------------------------------------------------------------------ */
/* Camera capture modal (shared pattern with /manual-entry)            */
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
            <XMark />
          </button>
        </div>
        <p className="mb-4 text-xs text-cyan-200/70">{hint}</p>

        <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
          {cameraError ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-white/60">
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
            disabled={!cameraError && !videoRef.current && !fileFallback}
            className="glow-cyan flex-1 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Capture Angle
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

function XMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-4 w-4">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const ANGLES = ["Front", "Left 30°", "Right 30°"] as const;

export default function RegisterBarcodePage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [schoolBarcode, setSchoolBarcode] = useState("");
  const [spaceSyncBarcode, setSpaceSyncBarcode] = useState("");
  const [qrData, setQrData] = useState("");
  const [facePhotos, setFacePhotos] = useState<(string | null)[]>([null, null, null]);
  const [captureAngle, setCaptureAngle] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const student = students.find((s) => s.id === selectedId) ?? null;

  useEffect(() => {
    const roster = loadStudents();
    setStudents(roster);
    if (roster.length > 0) setSelectedId(roster[0].id);
  }, []);

  // Hydrate drafts when the selected student changes.
  useEffect(() => {
    if (!student) return;
    setSchoolBarcode(student.schoolBarcode);
    setSpaceSyncBarcode(student.spaceSyncBarcode);
    setQrData(student.qrCodeData || `${student.studentId}|${student.schoolBarcode}`);
    setFacePhotos([
      student.facePhotos[0] ?? null,
      student.facePhotos[1] ?? null,
      student.facePhotos[2] ?? null,
    ]);
  }, [student]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const commitBarcodes = useCallback(() => {
    if (!student) return;
    updateStudent(student.id, {
      schoolBarcode: schoolBarcode.trim() || student.schoolBarcode,
      spaceSyncBarcode: spaceSyncBarcode.trim() || student.spaceSyncBarcode,
      qrCodeData: qrData.trim() || student.qrCodeData,
    });
    setStudents(loadStudents());
    setToast(`Dual barcodes linked for ${student.fullName} (${student.studentId}).`);
  }, [student, schoolBarcode, spaceSyncBarcode, qrData]);

  const allAnglesCaptured = facePhotos.every((photo) => !!photo);

  const commitFacialRegistration = useCallback(() => {
    if (!student || !allAnglesCaptured) return;
    updateStudent(student.id, {
      facePhotos: facePhotos as string[],
      faceRegisteredAt: new Date().toISOString(),
    });
    setStudents(loadStudents());
    setToast(`3-angle facial registration committed for ${student.fullName}.`);
  }, [student, facePhotos, allAnglesCaptured]);

  return (
    <main className="relative mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <Link
          href="/"
          className="mb-2 inline-flex items-center gap-1.5 text-xs text-white/50 transition hover:text-cyan-200"
        >
          ← Kiosk Home
        </Link>
        <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          <ScanBarcode className="h-7 w-7 text-cyan-300" /> Dual Barcode Registration
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Bind SCH- school credentials &amp; SPSK- SpaceSync codes · enroll the 3-angle face set
        </p>
      </header>

      {/* Student selector --------------------------------------------------- */}
      <section className="mb-6">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-white/40">
          <UserRound className="h-3.5 w-3.5" /> Student Selector — Class IX A
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {students.map((rosterStudent) => (
            <button
              key={rosterStudent.id}
              type="button"
              onClick={() => setSelectedId(rosterStudent.id)}
              className={`glass-card p-3 text-left transition hover:-translate-y-0.5 ${
                selectedId === rosterStudent.id ? "ring-1 ring-cyan-400/60" : ""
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
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Barcode linking panel ------------------------------------------ */}
          <section className="glass-card p-6">
            <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-cyan-200">
              <Link2 className="h-4 w-4" /> Link Barcodes
            </h3>
            <p className="mb-5 text-xs text-white/45">
              {student.fullName} · {student.className} · Admission No {student.studentId}
            </p>

            <div className="space-y-5">
              <div>
                <label htmlFor="school-barcode" className="mb-1 block text-xs text-white/50">School Barcode (SCH-)</label>
                <input
                  id="school-barcode"
                  value={schoolBarcode}
                  onChange={(event) => setSchoolBarcode(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-sm text-white focus:border-cyan-400/50 focus:outline-none"
                />
              </div>
              <BarcodeCanvas value={schoolBarcode} ariaLabel={`School barcode ${schoolBarcode}`} />

              <div>
                <label htmlFor="spacesync-barcode" className="mb-1 block text-xs text-white/50">SpaceSync Barcode (SPSK-)</label>
                <input
                  id="spacesync-barcode"
                  value={spaceSyncBarcode}
                  onChange={(event) => setSpaceSyncBarcode(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-sm text-white focus:border-violet-300/50 focus:outline-none"
                />
              </div>
              <BarcodeCanvas value={spaceSyncBarcode} ariaLabel={`SpaceSync barcode ${spaceSyncBarcode}`} />

              <div>
                <label htmlFor="qr-data" className="mb-1 block text-xs text-white/50">QR Payload</label>
                <input
                  id="qr-data"
                  value={qrData}
                  onChange={(event) => setQrData(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-sm text-white focus:border-emerald-300/50 focus:outline-none"
                />
              </div>

              <div className="flex items-start gap-5 rounded-xl border border-white/10 bg-black/30 p-4">
                <div className="rounded-lg bg-white p-2">
                  {qrData.trim() ? (
                    <QRCodeSVG value={qrData} size={104} level="M" includeMargin />
                  ) : (
                    <div className="flex h-[104px] w-[104px] items-center justify-center text-[11px] text-black/40">
                      <QrCode className="h-8 w-8 opacity-40" />
                    </div>
                  )}
                </div>
                <div className="text-xs leading-relaxed text-white/55">
                  <p className="mb-1 font-semibold text-white/80">QR SVG render</p>
                  Encodes admission identity + dual barcodes for offline kiosk fallback.
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-emerald-200/80">
                    <Contact className="h-3.5 w-3.5" /> Printable on the ISO ID-1 card at /print-barcode
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={commitBarcodes}
                className="glow-cyan inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-5 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
              >
                <CheckCircle2 className="h-4 w-4" /> Commit Dual Barcode Binding
              </button>
            </div>
          </section>

          {/* 3-angle photo card --------------------------------------------- */}
          <section className="glass-card p-6">
            <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-violet-200">
              <Camera className="h-4 w-4" /> Facial Enrollment — 3 Angles
            </h3>
            <p className="mb-5 text-xs text-white/45">
              {student.faceRegisteredAt
                ? `Last registered ${new Date(student.faceRegisteredAt).toLocaleString()}`
                : "Not yet registered"}
            </p>

            <div className="grid grid-cols-3 gap-3">
              {ANGLES.map((angle, index) => (
                <button
                  key={angle}
                  type="button"
                  onClick={() => setCaptureAngle(index)}
                  className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-black/50 transition hover:border-cyan-400/50"
                >
                  {facePhotos[index] ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={facePhotos[index] as string}
                      alt={`${angle} enrollment photo`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full flex-col items-center justify-center gap-2 text-white/35 transition group-hover:text-cyan-200/80">
                      <Camera className="h-6 w-6" />
                      <span className="text-[11px]">{angle}</span>
                    </span>
                  )}
                  <span className="shimmer-badge absolute bottom-1.5 left-1.5 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white/85">
                    {angle}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!allAnglesCaptured}
                onClick={commitFacialRegistration}
                className="inline-flex items-center gap-2 rounded-xl border border-violet-400/40 bg-violet-400/15 px-5 py-2.5 text-sm font-semibold text-violet-100 transition hover:bg-violet-400/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <BadgeCheck className="h-4 w-4" /> Commit Facial Registration
              </button>
              <button
                type="button"
                onClick={() => setFacePhotos([null, null, null])}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/70 transition hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" /> Reset Angles
              </button>
            </div>
            {!allAnglesCaptured && (
              <p className="mt-3 text-[11px] text-amber-200/75">
                Capture all three angles before committing registration.
              </p>
            )}
          </section>
        </div>
      ) : (
        <section className="glass-card p-10 text-center text-sm text-white/55">
          Loading Class IX A roster…
        </section>
      )}

      {/* Camera modal -------------------------------------------------------- */}
      <CameraCaptureModal
        open={captureAngle !== null}
        title={`Enrollment Photo — ${captureAngle !== null ? ANGLES[captureAngle] : ""}`}
        hint="Center the face inside the reticle. Repeat for Front, Left 30° and Right 30°."
        onCapture={({ dataUrl }) => {
          if (captureAngle === null) return;
          setFacePhotos((photos) => photos.map((p, i) => (i === captureAngle ? dataUrl : p)));
        }}
        onClose={() => setCaptureAngle(null)}
      />

      {/* Toast ---------------------------------------------------------------- */}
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
