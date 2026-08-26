"use client";

import { useState } from "react";
import { ClipboardCheck, RotateCcw, ShieldAlert } from "lucide-react";
import type { CheckoutLogRecord } from "@/lib/types";
import CameraCapture from "./CameraCapture";

export interface ReturnComponentTabProps {
  /** Active (not yet returned) loans for the signed-in student. */
  activeLoans: CheckoutLogRecord[];
  /** Performs the return; receives the mandatory return photo. */
  onReturn: (logId: string, returnPhoto: string) => Promise<void> | void;
}

const RETURN_POLICY = [
  "Return components within 7 days of issue to avoid a lab privilege hold.",
  "Handle ESD-sensitive boards by the edges; use the anti-static bins at the workbench.",
  "Report damaged or missing units in the return note — the photo audit is cross-checked.",
  "A live camera photo of each returned component is mandatory for the audit trail.",
];

/**
 * Tab 2 — Return Component: pick an active loan, review the return policy,
 * and complete the MANDATORY live-camera return photo before logging.
 */
export default function ReturnComponentTab({ activeLoans, onReturn }: ReturnComponentTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(activeLoans[0]?.id ?? null);
  const [photoStep, setPhotoStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Keep selection valid when the loan list changes underneath us.
  const effectiveSelected =
    selectedId && activeLoans.some((l) => l.id === selectedId) ? selectedId : activeLoans[0]?.id ?? null;

  const handleConfirmPhoto = async (dataUrl: string) => {
    if (!effectiveSelected) {
      setPhotoStep(false);
      return;
    }
    setSubmitting(true);
    try {
      await onReturn(effectiveSelected, dataUrl);
      setPhotoStep(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div>
        <div className="mb-4 flex items-center gap-2">
          <RotateCcw className="h-4 w-4 text-emerald-300" />
          <p className="text-sm font-semibold text-white">Select an active loan to return</p>
        </div>

        {activeLoans.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/12 px-4 py-10 text-center text-xs text-white/40">
            No active loans. Borrowed components will appear here with their issue photos.
          </p>
        ) : (
          <ul className="space-y-3">
            {activeLoans.map((loan) => {
              const selected = loan.id === effectiveSelected;
              return (
                <li key={loan.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(loan.id)}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-cyan-400/40 bg-cyan-400/[0.07] shadow-[0_0_24px_rgba(34,211,238,0.15)]"
                        : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        selected ? "border-cyan-300 bg-cyan-400/30" : "border-white/25"
                      }`}
                    >
                      {selected ? <span className="h-2 w-2 rounded-full bg-cyan-300" /> : null}
                    </span>
                    {loan.snapshotUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={loan.snapshotUrl} alt={`Issue photo of ${loan.itemName}`} className="h-14 w-20 shrink-0 rounded-lg border border-white/10 object-cover" />
                    ) : (
                      <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-white/15 text-[9px] uppercase tracking-wider text-white/30">
                        No photo
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{loan.itemName}</span>
                      <span className="mt-0.5 block text-[11px] text-white/45">
                        Issued {new Date(loan.timestamp).toLocaleString()} · Due {new Date(loan.dueDate).toLocaleDateString()}
                      </span>
                      <span className="mt-1 inline-block rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-white/55">
                        Condition on issue: {loan.conditionStatus}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <aside className="glass-card sticky top-6 h-fit rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-300" />
          <p className="text-sm font-semibold text-white">Return Policy</p>
        </div>
        <ul className="mb-4 space-y-2">
          {RETURN_POLICY.map((rule) => (
            <li key={rule} className="flex gap-2 text-[11px] leading-relaxed text-white/55">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-300/70" />
              {rule}
            </li>
          ))}
        </ul>

        {photoStep && effectiveSelected ? (
          <CameraCapture
            label="Return component photo"
            hint="Capture the component as handed back — condition is verified against the issue photo."
            onCapture={(url) => void handleConfirmPhoto(url)}
            onCancel={() => setPhotoStep(false)}
            cancelLabel="Back"
          />
        ) : (
          <button
            type="button"
            disabled={!effectiveSelected || submitting}
            onClick={() => setPhotoStep(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-gradient-to-b from-emerald-400/20 to-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-100 shadow-[0_0_24px_rgba(52,211,153,0.25)] transition enabled:hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ClipboardCheck className="h-4 w-4" />
            {submitting ? "Logging return…" : "Return with camera photo"}
          </button>
        )}
      </aside>
    </div>
  );
}
