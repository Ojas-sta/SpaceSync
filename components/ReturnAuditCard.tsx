'use client';

import React from 'react';
import { CheckoutLogRecord } from '@/lib/seed-data';
import { CheckCircle2, Clock, Camera, ArrowRight, UserCheck } from 'lucide-react';

interface ReturnAuditCardProps {
  log: CheckoutLogRecord;
}

export default function ReturnAuditCard({ log }: ReturnAuditCardProps) {
  const isReturned = log.actionType === 'RETURN';
  const issuePhoto = log.componentPhoto || log.snapshotUrl;
  const returnPhoto = log.returnPhoto || log.snapshotUrl;

  return (
    <div className="glass-panel p-5 rounded-3xl border border-emerald-500/30 bg-zinc-950/90 flex flex-col gap-4 shadow-glass">
      
      {/* Header Info */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-extrabold text-white text-base">{log.itemName}</h4>
            <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full ${
              isReturned ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
            }`}>
              {isReturned ? 'Returned (Photo Verified)' : 'Active Loan'}
            </span>
          </div>
          <p className="text-[10px] font-mono text-cyan-400 mt-0.5">Log ID: {log.id}</p>
        </div>

        <span className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {log.conditionStatus}
        </span>
      </div>

      {/* Side-by-Side Dual Photo Audit Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        {/* Issue Photo Box */}
        <div className="p-3.5 rounded-2xl bg-black border border-white/10 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-cyan-400 flex items-center gap-1">
              <Camera className="w-3.5 h-3.5" /> 1. Issue Snapshot Photo
            </span>
            <span className="text-[9px] text-gray-500 font-mono">Issued</span>
          </div>

          <div className="w-full h-36 rounded-xl overflow-hidden border border-white/15 bg-zinc-900">
            {issuePhoto ? (
              <img src={issuePhoto} alt="Issue Snapshot" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">No Photo</div>
            )}
          </div>

          <div className="text-[11px] text-gray-300 space-y-0.5">
            <p className="flex items-center gap-1 font-medium">
              <UserCheck className="w-3.5 h-3.5 text-cyan-400" /> Issued By: <strong className="text-white">{log.studentName}</strong>
            </p>
            <p className="flex items-center gap-1 text-[10px] text-gray-400">
              <Clock className="w-3 h-3" /> Issued Date: {new Date(log.timestamp).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Return Photo Box */}
        <div className="p-3.5 rounded-2xl bg-black border border-emerald-500/30 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-emerald-400" /> 2. Return Snapshot Photo
            </span>
            <span className="text-[9px] text-emerald-400 font-mono">Returned</span>
          </div>

          <div className="w-full h-36 rounded-xl overflow-hidden border border-emerald-500/40 bg-zinc-900">
            {returnPhoto ? (
              <img src={returnPhoto} alt="Return Snapshot" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">Awaiting Return</div>
            )}
          </div>

          <div className="text-[11px] text-gray-300 space-y-0.5">
            <p className="flex items-center gap-1 font-medium">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" /> Returned By: <strong className="text-emerald-300">{log.returnedByName || log.studentName}</strong>
            </p>
            <p className="flex items-center gap-1 text-[10px] text-gray-400">
              <Clock className="w-3 h-3" /> Returned Date: {log.returnTimestamp ? new Date(log.returnTimestamp).toLocaleString() : 'N/A'}
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
