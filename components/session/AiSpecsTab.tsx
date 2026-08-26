"use client";

import { useState } from "react";
import { AlertTriangle, Cpu, ExternalLink, ScanSearch, Zap } from "lucide-react";
import type { InventoryItem } from "@/lib/types";
import CameraCapture from "./CameraCapture";

/** Mirrors the POST /api/recognize-component response contract. */
export interface RecognizeComponentResult {
  partName: string;
  operatingVoltage: string;
  pinouts: string[];
  handlingPrecautions: string[];
  troubleshooting: string[];
}

export interface AiSpecsTabProps {
  catalog: InventoryItem[];
}

/**
 * Tab 4 — AI Component Specs: browsable pinout viewer plus a live vision
 * inspector that posts a camera snapshot to POST /api/recognize-component.
 */
export default function AiSpecsTab({ catalog }: AiSpecsTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(catalog[0]?.id ?? null);
  const [scanStep, setScanStep] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [result, setResult] = useState<RecognizeComponentResult | null>(null);

  const selected = catalog.find((it) => it.id === selectedId) ?? catalog[0] ?? null;

  const identify = async (dataUrl: string) => {
    setScanning(true);
    setScanError(null);
    setScanStep(false);
    try {
      const res = await fetch("/api/recognize-component", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: dataUrl }),
      });
      if (!res.ok) throw new Error(`Recognizer responded ${res.status}`);
      const data = (await res.json()) as RecognizeComponentResult;
      setResult(data);
    } catch (err) {
      setResult(null);
      setScanError(err instanceof Error ? err.message : "Vision inspection failed.");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      {/* Component picker + scan */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/40">Catalog</p>
        <ul className="space-y-2">
          {catalog.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                  selected?.id === item.id
                    ? "border-cyan-400/40 bg-cyan-400/[0.08]"
                    : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
              >
                <span className="block truncate text-xs font-medium text-white">{item.name}</span>
                <span className="mt-0.5 block text-[10px] text-white/40">{item.operatingVoltage}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center gap-2">
            <ScanSearch className="h-4 w-4 text-violet-300" />
            <p className="text-sm font-semibold text-white">AI Vision Inspector</p>
          </div>
          <p className="mb-3 text-[11px] leading-relaxed text-white/50">
            Photograph an unidentified component — the on-device heuristic matcher identifies it against the seed catalog.
          </p>
          {scanStep ? (
            <CameraCapture
              label="Inspect component"
              hint="Center the board and its pin labels in frame."
              onCapture={(url) => void identify(url)}
              onCancel={() => setScanStep(false)}
              cancelLabel="Close"
            />
          ) : (
            <button
              type="button"
              disabled={scanning}
              onClick={() => setScanStep(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/30 bg-gradient-to-b from-violet-400/20 to-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-100 shadow-[0_0_24px_rgba(167,139,250,0.25)] transition enabled:hover:brightness-125 disabled:opacity-40"
            >
              {scanning ? "Analyzing…" : "Scan component"}
            </button>
          )}
        </div>
      </div>

      {/* Detail pane */}
      <div className="space-y-4">
        {selected ? (
          <div className="glass-card rounded-2xl p-5">
            <div className="mb-1 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-cyan-300" />
                <h3 className="text-base font-semibold text-white">{selected.name}</h3>
              </div>
              <span className="shrink-0 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/50">
                {selected.category}
              </span>
            </div>
            <p className="mb-4 text-[11px] text-white/40">
              SKU {selected.sku} · Bin {selected.locationBin}
            </p>

            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-3">
                <p className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-amber-200/80">
                  <Zap className="h-3 w-3" /> Operating Voltage
                </p>
                <p className="text-sm font-semibold text-amber-100">{selected.operatingVoltage}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <p className="mb-1 text-[10px] uppercase tracking-widest text-white/40">Stock</p>
                <p className="text-sm font-semibold text-white">
                  {selected.availableQty} of {selected.totalQty} available
                </p>
              </div>
            </div>

            <section className="mb-4">
              <p className="mb-2 text-[10px] uppercase tracking-widest text-cyan-200/70">Pinout Summary</p>
              <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/50 p-3.5 font-mono text-[11px] leading-relaxed text-cyan-100/90">
{selected.pinoutSummary}
              </pre>
            </section>

            <section className="mb-4">
              <p className="mb-2 text-[10px] uppercase tracking-widest text-white/40">Handling Notes</p>
              <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs leading-relaxed text-white/65">
                {selected.handlingNotes}
              </p>
            </section>

            <a
              href={selected.datasheetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 transition hover:text-cyan-200"
            >
              Datasheet <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ) : null}

        {scanError ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-400/[0.07] p-3.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
            <p className="text-xs text-red-200/90">{scanError}</p>
          </div>
        ) : null}

        {result ? (
          <div className="glass-card rounded-2xl p-5">
            <p className="mb-1 text-[10px] uppercase tracking-widest text-violet-200/70">Vision match result</p>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="text-lg font-semibold text-white">{result.partName}</h3>
              <span className="rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                {result.operatingVoltage}
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <p className="mb-1.5 text-[10px] uppercase tracking-widest text-cyan-200/70">Pinouts</p>
                <ul className="space-y-1">
                  {result.pinouts.map((pin) => (
                    <li key={pin} className="rounded-md border border-white/10 bg-black/40 px-2 py-1 font-mono text-[11px] text-cyan-100/85">
                      {pin}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 text-[10px] uppercase tracking-widest text-white/40">Handling Precautions</p>
                <ul className="space-y-1">
                  {result.handlingPrecautions.map((note) => (
                    <li key={note} className="text-[11px] leading-relaxed text-white/60">• {note}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 text-[10px] uppercase tracking-widest text-white/40">Troubleshooting</p>
                <ul className="space-y-1">
                  {result.troubleshooting.map((tip) => (
                    <li key={tip} className="text-[11px] leading-relaxed text-white/60">• {tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
