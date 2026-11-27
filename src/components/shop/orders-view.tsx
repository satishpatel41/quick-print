"use client";

import clsx from "clsx";
import { Search } from "lucide-react";
import { useState } from "react";
import { OrdersTable } from "@/components/shop/orders-table";
import { statusPresentation } from "@/lib/order-status";
import { useHydrated, useOrdersState } from "@/lib/store";

const FILTERS = ["All", "New", "Paid", "Printing", "Ready", "Collected", "Cancelled"] as const;
type Filter = (typeof FILTERS)[number];

export function OrdersView() {
  const hydrated = useHydrated();
  const { orders } = useOrdersState();
  const [filter, setFilter] = useState<Filter>("All");
  const [q, setQ] = useState("");

  if (!hydrated) {
    return (
      <main className="p-6">
        <p role="status" className="text-muted">
          Loading orders…
        </p>
      </main>
    );
  }

  const term = q.trim().toLowerCase().replace(/[\s-]/g, "");
  const shown = orders.filter((o) => {
    if (filter !== "All" && statusPresentation(o.status).label !== filter) return false;
    if (!term) return true;
    return (
      o.ref.toLowerCase().replace("-", "").includes(term) ||
      o.customerPhone.replace(/\s/g, "").includes(term) ||
      (o.customerName ?? "").toLowerCase().includes(term)
    );
  });

  return (
    <main className="space-y-5 p-4 md:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Orders</h1>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={clsx(
                "min-h-10 rounded-full px-4 text-sm font-semibold transition",
                filter === f ? "bg-brand-700 text-white" : "border border-line bg-white hover:border-brand-600",
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <label htmlFor="order-search" className="sr-only">
            Search by order ID, name or phone
          </label>
          <input
            id="order-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order ID or phone"
            className="min-h-11 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <p className="sr-only" role="status">
        {shown.length} {shown.length === 1 ? "order" : "orders"} shown
      </p>
      <OrdersTable
        orders={shown}
        emptyTitle={orders.length === 0 ? "No orders yet" : "No orders match"}
        emptyHint={orders.length === 0 ? "New orders appear here as customers pay." : "Try a different filter or search."}
      />
    </main>
  );
}
