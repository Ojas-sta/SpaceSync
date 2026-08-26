"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw, VideoOff } from "lucide-react";

export interface CameraCaptureProps {
  /** Heading shown above the viewfinder (e.g. "Batch Checkout Photo"). */
  label: string;
  /** Optional helper line under the heading (e.g. "Include all components in frame"). */
  hint?: string;
  /** Called with a JPEG data URL once the user confirms the shot. */
  onCapture: (dataUrl: string) => void;
  /** Optional cancel action rendered beside the shutter. */
  onCancel?: () => void;
  cancelLabel?: string;
}

/**
 * Reusable live-camera snapshot panel used by the checkout batch photo,
 * the return photo gate, and the 3-angle face enrollment modal.
 */
export default function CameraCapture({
  label,
  hint,
  onCapture,
  onCancel,
  cancelLabel = "Cancel",
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shot, setShot] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setReady(false);
  }, []);

  const startStream = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
        setReady(true);
      }
    } catch {
      setError(
        "Camera unavailable or permission denied. Allow camera access to continue — the photo audit trail is mandatory."
      );
    }
  }, []);

  useEffect(() => {
    void startStream();
    return stopStream;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const takeShot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !ready) return;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setShot(canvas.toDataURL("image/jpeg", 0.82));
    stopStream();
  };

  const retake = () => {
    setShot(null);
    void startStream();
  };

  return (
    <div className="w-full">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">{label}</p>
          {hint ? <p className="mt-0.5 text-xs text-white/50">{hint}</p> : null}
        </div>
        <span className="shrink-0 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-cyan-300">
          Mandatory
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/60" style={{ aspectRatio: "16 / 9" }}>
        {shot ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot} alt="Captured audit photo" className="h-full w-full object-cover" />
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full scale-x-[-1] object-cover"
            />
            {/* reticle overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-[62%] w-[42%] rounded-[45%] border border-cyan-300/40 shadow-[0_0_24px_rgba(34,211,238,0.25)]" />
            </div>
            {!ready && !error ? (
              <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white/50">
                <RefreshCw className="h-4 w-4 animate-spin" /> Starting camera…
              </div>
            ) : null}
          </>
        )}

        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <VideoOff className="h-7 w-7 text-red-400/80" />
            <p className="text-xs leading-relaxed text-white/60">{error}</p>
            <button
              type="button"
              onClick={() => void startStream()}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
            >
              Retry camera
            </button>
          </div>
        ) : null}

        {/* corner ticks */}
        {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "left-3 bottom-3 border-b-2 border-l-2", "right-3 bottom-3 border-b-2 border-r-2"].map(
          (pos) => (
            <span key={pos} className={`pointer-events-none absolute h-5 w-5 rounded-sm border-cyan-300/50 ${pos}`} />
          )
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-white/12 bg-white/5 px-4 py-2 text-xs font-medium text-white/70 transition hover:bg-white/10"
          >
            {cancelLabel}
          </button>
        ) : null}
        {shot ? (
          <>
            <button
              type="button"
              onClick={retake}
              className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-4 py-2 text-xs font-medium text-white/70 transition hover:bg-white/10"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retake
            </button>
            <button
              type="button"
              onClick={() => onCapture(shot)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/15 px-4 py-2 text-xs font-semibold text-emerald-200 shadow-[0_0_18px_rgba(52,211,153,0.25)] transition hover:bg-emerald-400/25"
            >
              <Check className="h-3.5 w-3.5" /> Confirm photo
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={takeShot}
            disabled={!ready}
            className="flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/15 px-4 py-2 text-xs font-semibold text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.25)] transition enabled:hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Camera className="h-3.5 w-3.5" /> Capture
          </button>
        )}
      </div>
    </div>
  );
}
