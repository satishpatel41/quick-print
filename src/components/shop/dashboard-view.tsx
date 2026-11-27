"use client";

import clsx from "clsx";
import { CheckCircle2, Clock, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { OrdersTable } from "@/components/shop/orders-table";
import { DEMO_SHOP } from "@/lib/shop";
import { setAcceptingOrders, useHydrated, useOrdersState } from "@/lib/store";

function isToday(iso: string) {
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

function StatCard({
  label,
  value,
  icon,
  tint,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tint: string;
}) {
  return (
    <div className={clsx("flex items-center gap-4 rounded-2xl p-5", tint)}>
      <div className="grid size-14 place-items-center rounded-xl bg-white/70">{icon}</div>
      <div>
        <p className="text-sm font-medium text-ink/80">{label}</p>
        <p className="text-3xl font-extrabold leading-tight">{value}</p>
      </div>
    </div>
  );
}

export function LiveSwitch() {
  const { acceptingOrders } = useOrdersState();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={acceptingOrders}
      onClick={() => setAcceptingOrders(!acceptingOrders)}
      className={clsx(
        "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold",
        acceptingOrders ? "bg-brand-100 text-brand-800" : "bg-orange-100 text-orange-800",
      )}
      title={acceptingOrders ? "Click to pause new orders" : "Click to accept orders again"}
    >
      <span className={clsx("size-2.5 rounded-full", acceptingOrders ? "bg-brand-600" : "bg-orange-500")} aria-hidden />
      {acceptingOrders ? "Live" : "Paused"}
      <span className="sr-only">: accepting online orders</span>
    </button>
  );
}

export function DashboardView() {
  const hydrated = useHydrated();
  const { orders } = useOrdersState();

  if (!hydrated) {
    return (
      <main className="p-6">
        <p role="status" className="text-muted">
          Loading dashboard…
        </p>
      </main>
    );
  }

  const count = (...s: string[]) => orders.filter((o) => s.includes(o.status)).length;
  const today = orders.filter((o) => isToday(o.createdAt));

  return (
    <main className="space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Welcome, {DEMO_SHOP.name}!</h1>
        <LiveSwitch />
      </div>

      <section aria-label="Order summary" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="New Orders"
          value={count("submitted", "awaiting_payment", "paid", "queued")}
          icon={<ShoppingCart className="size-8 text-brand-700" aria-hidden />}
          tint="bg-brand-100"
        />
        <StatCard
          label="Pending Printing"
          value={count("printing")}
          icon={<Clock className="size-8 text-blue-600" aria-hidden />}
          tint="bg-blue-100"
        />
        <StatCard
          label="Ready for Pickup"
          value={count("ready")}
          icon={<CheckCircle2 className="size-8 text-violet-600" aria-hidden />}
          tint="bg-violet-100"
        />
      </section>

      <section aria-labelledby="today" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="today" className="text-xl font-bold">
            Today&apos;s Orders
          </h2>
          <Link href="/shop/orders" className="text-sm font-semibold text-brand-800 underline-offset-2 hover:underline">
            View all orders
          </Link>
        </div>
        <OrdersTable
          orders={today}
          emptyTitle="No orders today yet"
          emptyHint="New orders appear here the moment a customer pays."
        />
      </section>
    </main>
  );
}
