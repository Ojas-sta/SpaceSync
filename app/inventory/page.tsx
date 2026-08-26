"use client";

/**
 * /inventory — SpaceSync Real-Time Inventory Dashboard
 * Pitch Black OLED Glassmorphism · live SSE stock sync via EventSource(/api/events)
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  FileText,
  ShieldAlert,
  SignalHigh,
  X,
  Zap,
} from "lucide-react";
import { getInventory } from "@/lib/supabase";
import type { InventoryItem } from "@/lib/types";

const CATEGORIES = ["All", "Microcontroller", "Sensor", "Actuator", "Power"] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

export default function InventoryPage() {
  const [baseItems, setBaseItems] = useState<InventoryItem[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [datasheetItem, setDatasheetItem] = useState<InventoryItem | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  /* ---- initial load ---- */
  useEffect(() => {
    let cancelled = false;
    try {
      const inv = getInventory();
      const cloned = JSON.parse(JSON.stringify(inv)) as InventoryItem[];
      if (!cancelled) {
        setBaseItems(cloned);
        setItems(cloned);
      }
    } catch {
      if (!cancelled) {
        setBaseItems([]);
        setItems([]);
      }
    }
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- SSE live sync ---- */
  useEffect(() => {
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      try {
        const es = new EventSource("/api/events");
        esRef.current = es;

        es.onopen = () => setConnected(true);

        es.onmessage = (evt: MessageEvent<string>) => {
          let parsed: unknown;
          try {
            parsed = JSON.parse(evt.data);
          } catch {
            return;
          }
          const rec = parsed as Record<string, unknown>;
          const kind = typeof rec.type === "string" ? rec.type : "";

          if (kind === "ping") {
            setLastSyncAt(new Date().toLocaleTimeString());
            return;
          }

          // Full snapshot broadcast
          if (Array.isArray(rec.items)) {
            const snap = rec.items as Array<{ id: string; availableQty: number }>;
            setItems((prev) =>
              prev.map((it) => {
                const hit = snap.find((s) => s.id === it.id);
                return hit ? { ...it, availableQty: hit.availableQty } : it;
              })
            );
            setLastSyncAt(new Date().toLocaleTimeString());
            return;
          }

          // Single-item stock delta broadcast
          const targetId = typeof rec.itemId === "string" ? rec.itemId : typeof rec.id === "string" ? rec.id : null;
          if (targetId && typeof rec.availableQty === "number") {
            const qty = rec.availableQty;
            setItems((prev) =>
              prev.map((it) => (it.id === targetId ? { ...it, availableQty: qty } : it))
            );
            setBaseItems((prev) =>
              prev.map((it) => (it.id === targetId ? { ...it, availableQty: qty } : it))
            );
            setLastSyncAt(new Date().toLocaleTimeString());
          }
        };

        es.onerror = () => {
          setConnected(false);
          es.close();
          esRef.current = null;
          // exponential-lite reconnect
          if (retryTimer) clearTimeout(retryTimer);
          retryTimer = setTimeout(connect, 3000);
        };
      } catch {
        setConnected(false);
      }
    };

    connect();
    return () => {
      if (retryTimer) clearTimeout(retryTimer);
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, []);

  const manualRefresh = useCallback(() => {
    try {
      const inv = JSON.parse(JSON.stringify(getInventory())) as InventoryItem[];
      setItems(inv);
      setLastSyncAt(new Date().toLocaleTimeString());
    } catch {
      /* store unavailable — keep current view */
    }
  }, []);

  /* ---- derived metrics ---- */
  const metrics = useMemo(() => {
    const totalUnits = items.reduce((acc, it) => acc + it.totalQty, 0);
    const availableUnits = items.reduce((acc, it) => acc + Math.max(0, it.availableQty), 0);
    const activeLoans = Math.max(0, totalUnits - availableUnits);
    const lowStock = items.filter((it) => it.availableQty <= Math.max(1, Math.ceil(it.totalQty * 0.2)));
    return { totalUnits, availableUnits, activeLoans, lowStockCount: lowStock.length };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      const catOk = category === "All" || it.category === category;
      const qOk =
        q.length === 0 ||
        it.name.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        it.locationBin.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [items, search, category]);

  const fmtPct = (a: number, t: number) => (t <= 0 ? 0 : Math.round((Math.max(0, a) / t) * 100));

  return (
    <main className="min-h-screen w-full bg-black text-white antialiased">
      {/* ambient halos */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(900px 480px at 12% -8%, rgba(6,182,212,0.10), transparent 60%), radial-gradient(760px 420px at 88% 108%, rgba(139,92,246,0.09), transparent 60%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8">
        {/* header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 backdrop-blur-xl transition hover:border-cyan-300/40 hover:bg-white/10"
              aria-label="Back to landing"
            >
              <ArrowLeft className="h-5 w-5 text-white/80" />
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <Database className="h-6 w-6 text-cyan-300" />
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Real-Time Inventory</h1>
              </div>
              <p className="mt-1 text-sm text-white/50">
                Autonomous STEM Lab · Class IX A Component Vault
              </p>
            </div>
          </div>

          {/* live stream badge */}
          <button
            onClick={manualRefresh}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium backdrop-blur-xl transition hover:border-cyan-300/40"
            title="Manual refresh from store"
          >
            {connected ? (
              <SignalHigh className="h-4 w-4 animate-pulse text-emerald-400" />
            ) : (
              <RefreshCw className="h-4 w-4 animate-spin text-amber-400" />
            )}
            <span className={connected ? "text-emerald-300" : "text-amber-300"}>
              {connected ? "LIVE STREAM" : "RECONNECTING"}
            </span>
            <span className="text-white/35">{lastSyncAt ? `· ${lastSyncAt}` : "· /api/events"}</span>
          </button>
        </header>

        {/* metric cards */}
        <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MetricTile icon={<Boxes className="h-5 w-5 text-cyan-300" />} label="Total Units" value={metrics.totalUnits} accent="cyan" />
          <MetricTile icon={<PackageCheck className="h-5 w-5 text-emerald-300" />} label="Stock Available" value={metrics.availableUnits} accent="emerald" />
          <MetricTile icon={<Activity className="h-5 w-5 text-violet-300" />} label="Active Loans" value={metrics.activeLoans} accent="violet" />
          <MetricTile
            icon={<AlertTriangle className={`h-5 w-5 ${metrics.lowStockCount > 0 ? "text-amber-300" : "text-white/60"}`} />}
            label="Low Stock Alerts"
            value={metrics.lowStockCount}
            accent="amber"
          />
        </section>

        {/* filters */}
        <section className="glass-card mb-6 flex flex-wrap items-center gap-3 rounded-2xl p-4">
          <Layers className="ml-1 h-4 w-4 shrink-0 text-white/50" />
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                category === c
                  ? "border-cyan-300/50 bg-cyan-400/15 text-cyan-200 glow-cyan"
                  : "border-white/10 bg-white/5 text-white/60 hover:border-white/25 hover:text-white/90"
              }`}
            >
              {c}
            </button>
          ))}
          <div className="relative ml-auto min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, bin…"
              className="w-full rounded-full border border-white/10 bg-black/40 py-2 pl-9 pr-4 text-sm text-white placeholder:text-white/30 outline-none backdrop-blur-xl transition focus:border-cyan-300/50"
            />
          </div>
        </section>

        {/* privacy notice */}
        <section className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/5 p-4 backdrop-blur-xl">
          <ShieldAlert className="h-5 w-5 shrink-0 text-violet-300" />
          <div className="text-sm">
            <span className="font-semibold text-violet-200">Privacy Access Control Stream.</span>{" "}
            <span className="text-white/60">
              Component photo audit ledgers (issue / return snapshots) are restricted streams — visible only inside{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-cyan-200">/session</code> and{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-cyan-200">/admin</code>. This public dashboard exposes stock levels and datasheets only.
            </span>
          </div>
        </section>

        {/* inventory grid */}
        {filtered.length === 0 ? (
          <div className="glass-card rounded-3xl p-16 text-center">
            <Cpu className="mx-auto mb-4 h-10 w-10 text-white/25" />
            <p className="text-white/60">No components match this filter.</p>
            <button
              onClick={() => {
                setCategory("All");
                setSearch("");
              }}
              className="mt-4 rounded-full border border-cyan-300/40 bg-cyan-400/10 px-5 py-2 text-sm text-cyan-200 transition hover:bg-cyan-400/20"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((it) => {
              const pct = fmtPct(it.availableQty, it.totalQty);
              const low = it.availableQty <= Math.max(1, Math.ceil(it.totalQty * 0.2));
              return (
                <article key={it.id} className="glass-card group relative overflow-hidden rounded-3xl p-6 transition duration-500 hover:border-cyan-300/30">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                        <Cpu className="h-5 w-5 text-cyan-300" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold leading-tight text-white/95">{it.name}</h3>
                        <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-white/40">{it.sku}</p>
                      </div>
                    </div>
                    <span className="shimmer-badge shrink-0 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                      {it.category}
                    </span>
                  </div>

                  {/* availability meter */}
                  <div className="mt-5">
                    <div className="mb-1.5 flex items-baseline justify-between text-xs">
                      <span className="text-white/50">Availability</span>
                      <span className={low ? "font-semibold text-amber-300" : "font-semibold text-emerald-300"}>
                        {it.availableQty} / {it.totalQty} units
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${pct}%`,
                          background: low
                            ? "linear-gradient(90deg, rgba(251,191,36,0.9), rgba(245,158,11,0.9))"
                            : "linear-gradient(90deg, rgba(16,185,129,0.9), rgba(6,182,212,0.9))",
                          boxShadow: low ? "0 0 12px rgba(245,158,11,0.5)" : "0 0 12px rgba(6,182,212,0.5)",
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/55">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-amber-300/80" /> {it.operatingVoltage}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-violet-300/80" /> Bin {it.locationBin}
                    </span>
                  </div>

                  <button
                    onClick={() => setDatasheetItem(it)}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-white/85 backdrop-blur-xl transition hover:border-cyan-300/40 hover:bg-cyan-400/10 hover:text-cyan-200"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open Datasheet & Pinout
                  </button>

                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* ---- Datasheet Modal ---- */}
      {datasheetItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setDatasheetItem(null)}
        >
          <div
            className="glass-card max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <span className="shimmer-badge rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                  {datasheetItem.category}
                </span>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight">{datasheetItem.name}</h2>
                <p className="mt-1 font-mono text-xs uppercase tracking-wider text-white/40">
                  {datasheetItem.sku} · Bin {datasheetItem.locationBin} · {datasheetItem.operatingVoltage}
                </p>
              </div>
              <button
                onClick={() => setDatasheetItem(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 transition hover:border-red-400/40 hover:bg-red-500/10"
                aria-label="Close datasheet"
              >
                <X className="h-4 w-4 text-white/70" />
              </button>
            </div>

            {datasheetItem.imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={datasheetItem.imageUrl}
                alt={datasheetItem.name}
                className="mb-6 h-44 w-full rounded-2xl border border-white/10 object-cover"
              />
            ) : null}

            <div className="space-y-5">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-cyan-300">Pinout Summary</h3>
                <pre className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/50 p-4 font-mono text-xs leading-relaxed text-emerald-200/90">
{datasheetItem.pinoutSummary}
                </pre>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-300">Handling Notes</h3>
                <p className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-white/75">
                  {datasheetItem.handlingNotes}
                </p>
              </div>

              {datasheetItem.datasheetUrl ? (
                <a
                  href={datasheetItem.datasheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-400/10 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
                >
                  <FileText className="h-4 w-4" />
                  Download Official Datasheet (PDF)
                </a>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/* ---------- small local components ---------- */

function MetricTile({
  icon,
  label,
  value,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  accent: "cyan" | "emerald" | "violet" | "amber";
}) {
  const glow: Record<typeof accent, string> = {
    cyan: "rgba(6,182,212,0.18)",
    emerald: "rgba(16,185,129,0.16)",
    violet: "rgba(139,92,246,0.16)",
    amber: "rgba(245,158,11,0.14)",
  };
  return (
    <div className="glass-card rounded-2xl p-5" style={{ boxShadow: `inset 0 1px 0 rgba(255,255,255,0.12), 0 0 32px ${glow[accent]}` }}>
      <div className="flex items-center gap-3">
        {icon}
        <span className="text-xs font-medium uppercase tracking-widest text-white/45">{label}</span>
      </div>
      <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
    </div>
  );}
