"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, Search, ShoppingCart, Trash2 } from "lucide-react";
import type { InventoryItem } from "@/lib/types";
import CameraCapture from "./CameraCapture";

export interface CartLine {
  inventoryId: string;
  qty: number;
}

export interface BorrowBasketTabProps {
  catalog: InventoryItem[];
  /** Performs the batch checkout; receives the mandatory live batch photo. */
  onCheckout: (lines: CartLine[], snapshotUrl: string) => Promise<void> | void;
}

/**
 * Tab 1 — Borrow Basket: searchable catalog, multi-component cart with qty
 * steppers, and a MANDATORY live camera batch photo before checkout commits.
 */
export default function BorrowBasketTab({ catalog, onCheckout }: BorrowBasketTabProps) {
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [photoStep, setPhotoStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (it) =>
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q)
    );
  }, [catalog, query]);

  const lines: CartLine[] = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([inventoryId, qty]) => ({ inventoryId, qty })),
    [cart]
  );
  const totalUnits = lines.reduce((sum, l) => sum + l.qty, 0);

  const setQty = (item: InventoryItem, next: number) => {
    setCart((prev) => {
      const clamped = Math.max(0, Math.min(next, item.availableQty));
      const copy = { ...prev };
      if (clamped === 0) delete copy[item.id];
      else copy[item.id] = clamped;
      return copy;
    });
  };

  const handleConfirmPhoto = async (dataUrl: string) => {
    if (lines.length === 0) {
      setPhotoStep(false);
      return;
    }
    setSubmitting(true);
    try {
      await onCheckout(lines, dataUrl);
      setCart({});
      setPhotoStep(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      {/* Catalog search + list */}
      <div>
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components by name, category or SKU…"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-cyan-400/40 focus:bg-white/[0.06]"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((item) => {
            const inCart = cart[item.id] ?? 0;
            const outOfStock = item.availableQty <= 0;
            return (
              <div
                key={item.id}
                className={`glass-card rounded-2xl p-4 transition ${inCart > 0 ? "border-cyan-400/35 shadow-[0_0_24px_rgba(34,211,238,0.15)]" : ""}`}
              >
                <div className="mb-1 flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold leading-snug text-white">{item.name}</p>
                  <span className="shrink-0 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-white/50">
                    {item.category}
                  </span>
                </div>
                <p className="text-[11px] text-white/40">SKU {item.sku} · Bin {item.locationBin}</p>
                <p className={`mt-2 text-xs font-medium ${outOfStock ? "text-red-300" : "text-emerald-300"}`}>
                  {outOfStock ? "Out of stock" : `${item.availableQty} of ${item.totalQty} available`}
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQty(item, inCart - 1)}
                      disabled={inCart === 0}
                      className="rounded-lg border border-white/12 bg-white/5 p-1.5 text-white/70 transition enabled:hover:bg-white/10 disabled:opacity-30"
                      aria-label={`Decrease ${item.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-semibold tabular-nums text-white">{inCart}</span>
                    <button
                      type="button"
                      onClick={() => setQty(item, inCart + 1)}
                      disabled={outOfStock || inCart >= item.availableQty}
                      className="rounded-lg border border-cyan-400/25 bg-cyan-400/10 p-1.5 text-cyan-200 transition enabled:hover:bg-cyan-400/20 disabled:opacity-30"
                      aria-label={`Increase ${item.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {inCart > 0 ? (
                    <button
                      type="button"
                      onClick={() => setQty(item, 0)}
                      className="flex items-center gap-1 text-[11px] text-red-300/80 transition hover:text-red-300"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
          {results.length === 0 ? (
            <p className="col-span-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-xs text-white/40">
              No components match “{query}”.
            </p>
          ) : null}
        </div>
      </div>

      {/* Basket rail */}
      <aside className="glass-card sticky top-6 h-fit rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-cyan-300" />
          <p className="text-sm font-semibold text-white">Borrow Basket</p>
          <span className="ml-auto rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-medium tabular-nums text-cyan-200">
            {totalUnits} unit{totalUnits === 1 ? "" : "s"}
          </span>
        </div>

        {lines.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/12 px-3 py-6 text-center text-xs text-white/40">
            Add components from the catalog. A live camera batch photo is required before checkout.
          </p>
        ) : (
          <ul className="mb-4 space-y-2">
            {lines.map((line) => {
              const item = catalog.find((it) => it.id === line.inventoryId);
              if (!item) return null;
              return (
                <li key={line.inventoryId} className="flex items-center justify-between gap-2 rounded-xl border border-white/8 border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="truncate text-xs text-white/85">{item.name}</span>
                  <span className="shrink-0 rounded-md bg-cyan-400/10 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-cyan-200">
                    ×{line.qty}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {photoStep && lines.length > 0 ? (
          <CameraCapture
            label="Batch checkout photo"
            hint="Frame yourself WITH every basket component for the audit ledger."
            onCapture={(url) => void handleConfirmPhoto(url)}
            onCancel={() => setPhotoStep(false)}
            cancelLabel="Back to basket"
          />
        ) : (
          <button
            type="button"
            disabled={lines.length === 0 || submitting}
            onClick={() => setPhotoStep(true)}
            className="w-full rounded-xl border border-cyan-400/30 bg-gradient-to-b from-cyan-400/20 to-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.25)] transition enabled:hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? "Logging checkout…" : "Checkout with camera photo"}
          </button>
        )}
      </aside>
    </div>
  );
}
