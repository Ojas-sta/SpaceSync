"use client";

import { ClipboardList } from "lucide-react";
import type { CheckoutLogRecord } from "@/lib/types";
import ReturnAuditCard from "./ReturnAuditCard";

export interface AuditLedgerTabProps {
  /** Full loan history for the signed-in student (checkouts + returns). */
  logs: CheckoutLogRecord[];
}

/**
 * Tab 3 — Loan & Return Photo Audit Ledger: chronological dual-photo cards
 * pairing every issue snapshot against its return verification photo.
 */
export default function AuditLedgerTab({ logs }: AuditLedgerTabProps) {
  const sorted = [...logs].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const activeCount = sorted.filter((l) => l.returnTimestamp === null && l.actionType === "CHECKOUT").length;
  const returnedCount = sorted.length - activeCount;

  if (sorted.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/12 px-4 py-12 text-center text-xs text-white/40">
        No loans yet. Your borrow and return history — with both audit photos — will build here.
      </p>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <ClipboardList className="h-4 w-4 text-violet-300" />
        <p className="text-sm font-semibold text-white">Photo Audit Ledger</p>
        <span className="ml-auto flex gap-2 text-[11px] text-white/45">
          <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-amber-300">
            {activeCount} active
          </span>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-emerald-300">
            {returnedCount} returned
          </span>
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {sorted.map((log) => (
          <ReturnAuditCard key={log.id} log={log} />
        ))}
      </div>
    </div>
  );
}
