"use client";

import { ArrowRight, CameraOff } from "lucide-react";
import type { CheckoutLogRecord } from "@/lib/types";

export interface ReturnAuditCardProps {
  log: CheckoutLogRecord;
}

function PhotoPane({
  src,
  alt,
  caption,
  value,
}: {
  src: string | null;
  alt: string;
  caption: string;
  value: string;
}) {
  return (
    <div className="min-w-0 flex-1">
      <div className="relative mb-2 overflow-hidden rounded-xl border border-white/10 bg-black/50" style={{ aspectRatio: "16 / 10" }}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className="h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white/30">
            <CameraOff className="h-4 w-4" />
            <span className="text-[9px] uppercase tracking-wider">No photo</span>
          </span>
        )}
      </div>
      <p className="text-[10px] uppercase tracking-widest text-white/40">{caption}</p>
      <p className="truncate text-xs font-medium text-white/85">{value}</p>
    </div>
  );
}

/**
 * Tab 3 building block — side-by-side dual-photo audit card:
 * ISSUE photo + timestamp + Issued By  ⇄  RETURN photo + Verified By.
 */
export default function ReturnAuditCard({ log }: ReturnAuditCardProps) {
  const returned = log.actionType === "RETURN" || log.returnTimestamp !== null;
  return (
    <article className="glass-card overflow-hidden rounded-2xl">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{log.itemName}</p>
          <p className="text-[11px] text-white/40">Loan #{log.id.slice(0, 8).toUpperCase()}</p>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest ${
            returned
              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
              : "border-amber-400/30 bg-amber-400/10 text-amber-300"
          }`}
        >
          {returned ? "Returned" : "Active"}
        </span>
      </header>

      <div className="flex items-stretch gap-3 p-4">
        {/* ISSUE side */}
        <PhotoPane
          src={log.snapshotUrl}
          alt={`Issue photo of ${log.itemName}`}
          caption={`Issued By · ${new Date(log.timestamp).toLocaleString()}`}
          value={log.studentName}
        />

        <div className="flex flex-col items-center justify-center px-1">
          <ArrowRight className="h-4 w-4 rotate-90 text-white/25 lg:rotate-0" />
        </div>

        {/* RETURN side */}
        <PhotoPane
          src={log.returnPhoto}
          alt={`Return photo of ${log.itemName}`}
          caption={
            log.returnTimestamp
              ? `Verified By · ${new Date(log.returnTimestamp).toLocaleString()}`
              : "Awaiting return"
          }
          value={returned ? log.returnedByName ?? "Lab Kiosk" : "—"}
        />
      </div>

      <footer className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[11px] text-white/45">
        <span>Due {new Date(log.dueDate).toLocaleDateString()}</span>
        <span>Condition: {log.conditionStatus}</span>
      </footer>
    </article>
  );
}
