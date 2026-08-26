"use client";

import { useState } from "react";
import { Check, ChevronLeft, ScanFace, X } from "lucide-react";
import CameraCapture from "./CameraCapture";

const ANGLES = ["Front", "Left 30°", "Right 30°"] as const;

export interface FaceEnrollModalProps {
  open: boolean;
  studentName: string;
  onClose: () => void;
  /** Receives the 3 captured angle data URLs in order: Front, Left 30°, Right 30°. */
  onComplete: (photos: string[]) => void;
}

/**
 * Multi-angle facial recognition enrollment modal — captures exactly three
 * angles (Front, Left 30°, Right 30°) before the set can be saved.
 */
export default function FaceEnrollModal({ open, studentName, onClose, onComplete }: FaceEnrollModalProps) {
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null]);
  const [step, setStep] = useState(0);

  if (!open) return null;

  const done = photos.every((p): p is string => p !== null);
  const currentAngle = ANGLES[step];

  const handleAngle = (dataUrl: string) => {
    setPhotos((prev) => {
      const next = [...prev];
      next[step] = dataUrl;
      return next;
    });
    if (step < ANGLES.length - 1) setStep(step + 1);
  };

  const reset = () => {
    setPhotos([null, null, null]);
    setStep(0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-lg rounded-3xl p-6 shadow-[0_0_60px_rgba(34,211,238,0.15)]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10">
              <ScanFace className="h-5 w-5 text-cyan-300" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Update Facial Recognition Photos</p>
              <p className="text-xs text-white/50">{studentName} · 3-angle enrollment</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
            aria-label="Close enrollment"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* angle progress */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          {ANGLES.map((angle, i) => (
            <button
              key={angle}
              type="button"
              onClick={() => setStep(i)}
              className={`rounded-xl border px-3 py-2 text-left transition ${
                i === step
                  ? "border-cyan-400/40 bg-cyan-400/10"
                  : photos[i]
                    ? "border-emerald-400/30 bg-emerald-400/5"
                    : "border-white/10 bg-white/[0.03]"
              }`}
            >
              <span className="block text-[11px] font-medium text-white">{angle}</span>
              <span className={`text-[10px] ${photos[i] ? "text-emerald-300" : "text-white/40"}`}>
                {photos[i] ? "Captured" : i === step ? "Recording…" : "Pending"}
              </span>
            </button>
          ))}
        </div>

        <CameraCapture
          key={`${currentAngle}-${photos[step] ? "done" : "live"}`}
          label={`Capture ${currentAngle} view`}
          hint={
            currentAngle === "Front"
              ? "Look straight into the lens, eyes level."
              : currentAngle === "Left 30°"
                ? "Rotate your head about 30° to your left."
                : "Rotate your head about 30° to your right."
          }
          onCapture={handleAngle}
          onCancel={onClose}
          cancelLabel="Not now"
        />

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step > 0 ? setStep(step - 1) : reset())}
            className="flex items-center gap-1 text-xs text-white/50 transition hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> {step > 0 ? "Previous angle" : "Start over"}
          </button>
          <button
            type="button"
            disabled={!done}
            onClick={() => {
              const set = photos.filter((p): p is string => p !== null);
              onComplete(set);
              reset();
            }}
            className="flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/15 px-4 py-2 text-xs font-semibold text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.3)] transition enabled:hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" /> Save 3-angle set
          </button>
        </div>
      </div>
    </div>
  );
}
