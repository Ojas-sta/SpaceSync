"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ScanFace,
  Barcode,
  Lock,
  X,
  ShieldCheck,
  CameraOff,
  RefreshCw,
  KeyRound,
  CreditCard,
  ArrowLeft,
} from "lucide-react";
import type { StudentRecord } from "@/lib/types";
import { getStudents } from "@/lib/supabase";

type ScanMode = "face" | "barcode";

const ADMIN_PIN = "8888";

export default function ScanPage() {
  const router = useRouter();
  const students = getStudents();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<ScanMode>("face");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState("Initializing sensor array…");
  const [detectedStudent, setDetectedStudent] = useState<StudentRecord | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyInput, setVerifyInput] = useState("");
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPin, setAdminPin] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);

  const [barcodeInput, setBarcodeInput] = useState("");
  const [barcodeError, setBarcodeError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraReady(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera API unavailable in this browser");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraReady(true);
      setScanStatus(mode === "face" ? "Scanning for facial landmarks…" : "Awaiting school barcode…");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown camera initialization failure";
      setCameraError(
        `Camera unavailable (${message}). Use Manual Entry or a registered barcode instead.`,
      );
      setScanStatus("Camera offline — fallback entry available.");
    }
  }, [mode]);

  useEffect(() => {
    void startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  // Simulated kiosk detection loop: once the feed is live in face mode,
  // the reticle "locks" onto the next roster member and requests verification.
  useEffect(() => {
    if (!cameraReady || mode !== "face" || showVerifyModal) return;
    setScanStatus("Scanning for facial landmarks…");
    const timer = window.setTimeout(() => {
      const candidate = students[Math.floor(Math.random() * students.length)] ?? null;
      if (candidate) {
        setDetectedStudent(candidate);
        setScanStatus(`Match confidence locked · ${candidate.fullName}`);
        setShowVerifyModal(true);
      }
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [cameraReady, mode, showVerifyModal, students]);

  const handleBarcodeLookup = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBarcodeError(null);
    const query = barcodeInput.trim().toUpperCase();
    if (!query) return;
    const match = students.find(
      (student) =>
        student.schoolBarcode.toUpperCase() === query ||
        student.spaceSyncBarcode.toUpperCase() === query,
    );
    if (!match) {
      setBarcodeError(`No student bound to barcode "${barcodeInput.trim()}". Register at /register-barcode.`);
      return;
    }
    setDetectedStudent(match);
    setShowVerifyModal(true);
  };

  const handleVerify = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setVerifyError(null);
    const student = detectedStudent;
    if (!student) return;
    const value = verifyInput.trim();
    if (!value) return;

    const matchesAdmission =
      value.toUpperCase() === student.studentId.toUpperCase() ||
      value.replace(/\s+/g, "").toUpperCase() === student.studentId.toUpperCase();
    const matchesPin = /^\d{6}$/.test(value) && value === student.authCode;

    if (!matchesAdmission && !matchesPin) {
      setVerifyError("Verification failed. Enter the Admission ID (e.g. I-16/1109) or the 6-digit lab PIN.");
      return;
    }

    router.push(`/session?studentId=${encodeURIComponent(student.studentId)}`);
  };

  const handleAdminUnlock = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAdminError(null);
    if (adminPin.trim() !== ADMIN_PIN) {
      setAdminError("Incorrect administrator PIN.");
      return;
    }
    router.push("/admin");
  };

  const closeVerifyModal = () => {
    setShowVerifyModal(false);
    setVerifyInput("");
    setVerifyError(null);
    setDetectedStudent(null);
    setScanStatus(cameraReady ? "Scanning for facial landmarks…" : scanStatus);
  };

  return (
    <main className="page-shell scan-shell">
      <header className="scan-header">
        <Link href="/" className="glass-button back-button">
          <ArrowLeft size={16} strokeWidth={2} />
          Portal
        </Link>
        <span className="shimmer-badge">Kiosk · Face + Dual-Barcode Auth</span>
      </header>

      <section className="scan-stage">
        <h1 className="hero-title">
          Live <span className="text-gradient-cyan">Face Scanner</span>
        </h1>

        <div className="mode-toggle glass-card" role="tablist" aria-label="Scan mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "face"}
            className={`mode-option ${mode === "face" ? "is-active" : ""}`}
            onClick={() => setMode("face")}
          >
            <ScanFace size={17} strokeWidth={1.9} />
            Face Recognition
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "barcode"}
            className={`mode-option ${mode === "barcode" ? "is-active" : ""}`}
            onClick={() => setMode("barcode")}
          >
            <Barcode size={17} strokeWidth={1.9} />
            School Barcode
          </button>
        </div>

        <div className={`scanner-frame ${cameraError ? "is-error" : ""}`}>
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`scanner-video ${cameraReady ? "" : "is-hidden"}`}
          />

          {!cameraReady && (
            <div className="scanner-fallback">
              <CameraOff size={34} strokeWidth={1.4} />
              <p>{cameraError ?? "Requesting camera permission…"}</p>
              <button type="button" className="glass-button" onClick={() => void startCamera()}>
                <RefreshCw size={15} strokeWidth={2} />
                Retry Camera
              </button>
              <Link href="/manual-entry" className="glass-button">
                <KeyRound size={15} strokeWidth={2} />
                Manual Entry
              </Link>
            </div>
          )}

          {cameraReady && mode === "face" && (
            <div className="reticle-overlay" aria-hidden="true">
              <span className="reticle-corner tl" />
              <span className="reticle-corner tr" />
              <span className="reticle-corner bl" />
              <span className="reticle-corner br" />
              <div className="reticle-scanline" />
              <div className="reticle-face-guide">
                <span className="landmark lm-eye-l" />
                <span className="landmark lm-eye-r" />
                <span className="landmark lm-nose" />
                <span className="landmark lm-mouth-l" />
                <span className="landmark lm-mouth-r" />
              </div>
            </div>
          )}

          <div className="scanner-status">
            <span className={`status-dot ${cameraReady ? "is-live" : ""}`} />
            {scanStatus}
          </div>
        </div>

        {mode === "barcode" && (
          <form onSubmit={handleBarcodeLookup} className="glass-card barcode-entry">
            <label htmlFor="school-barcode" className="field-label">
              School / SpaceSync Barcode
            </label>
            <input
              id="school-barcode"
              className="text-input"
              placeholder="SCH-IXA-1109"
              value={barcodeInput}
              onChange={(event) => setBarcodeInput(event.target.value)}
              autoComplete="off"
            />
            {barcodeError && <p className="field-error">{barcodeError}</p>}
            <button type="submit" className="primary-button glow-cyan">
              <Barcode size={16} strokeWidth={2} />
              Lookup Student
            </button>
          </form>
        )}
      </section>

      <button
        type="button"
        className="admin-lock-button glass-button"
        onClick={() => setShowAdminModal(true)}
      >
        <Lock size={15} strokeWidth={2} />
        Admin Lock
      </button>

      {showVerifyModal && detectedStudent && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Login verification">
          <div className="glass-card modal-panel">
            <button type="button" className="modal-close" onClick={closeVerifyModal} aria-label="Close">
              <X size={18} strokeWidth={2} />
            </button>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={detectedStudent.avatarUrl} alt="" className="modal-avatar" />
            <h2 className="modal-title">{detectedStudent.fullName}</h2>
            <p className="modal-subtitle">
              {detectedStudent.className} · Admission {detectedStudent.studentId}
            </p>

            <form onSubmit={handleVerify} className="modal-form">
              <label htmlFor="verify-input" className="field-label">
                Login Verification
              </label>
              <div className="verify-hints">
                <span className="hint-chip">
                  <CreditCard size={13} strokeWidth={2} /> Admission ID · {detectedStudent.studentId}
                </span>
                <span className="hint-chip">
                  <KeyRound size={13} strokeWidth={2} /> 6-digit PIN
                </span>
              </div>
              <input
                id="verify-input"
                className="text-input"
                placeholder={detectedStudent.studentId}
                value={verifyInput}
                onChange={(event) => setVerifyInput(event.target.value)}
                autoComplete="off"
                autoFocus
              />
              {verifyError && <p className="field-error">{verifyError}</p>}
              <button type="submit" className="primary-button glow-cyan">
                <ShieldCheck size={16} strokeWidth={2} />
                Verify &amp; Enter Lab
              </button>
            </form>
          </div>
        </div>
      )}

      {showAdminModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Administrator unlock">
          <div className="glass-card modal-panel modal-panel-narrow">
            <button
              type="button"
              className="modal-close"
              onClick={() => setShowAdminModal(false)}
              aria-label="Close"
            >
              <X size={18} strokeWidth={2} />
            </button>
            <Lock size={26} strokeWidth={1.6} className="modal-icon" />
            <h2 className="modal-title">Administrator Lock</h2>
            <p className="modal-subtitle">Enter the instructor PIN to open the teacher portal.</p>
            <form onSubmit={handleAdminUnlock} className="modal-form">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                className="text-input pin-input"
                placeholder="••••"
                value={adminPin}
                onChange={(event) => setAdminPin(event.target.value)}
                autoComplete="off"
                autoFocus
              />
              {adminError && <p className="field-error">{adminError}</p>}
              <button type="submit" className="primary-button glow-cyan">
                <ShieldCheck size={16} strokeWidth={2} />
                Unlock Admin Portal
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
