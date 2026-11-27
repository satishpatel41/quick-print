import clsx from "clsx";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Badge, Card, EmptyState } from "@/components/ui";
import { statusPresentation } from "@/lib/order-status";
import { formatINR } from "@/lib/pricing";
import type { OrderRecord, OrderStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, tone } = statusPresentation(status);
  return <Badge tone={tone}>{label}</Badge>;
}

export function OrdersTable({
  orders,
  emptyTitle = "No orders yet",
  emptyHint,
}: {
  orders: OrderRecord[];
  emptyTitle?: string;
  emptyHint?: string;
}) {
  if (orders.length === 0) {
    return (
      <Card>
        <EmptyState icon={<ShoppingBag className="size-7" />} title={emptyTitle}>
          {emptyHint}
        </EmptyState>
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Orders</caption>
          <thead className="bg-brand-50 text-xs uppercase tracking-wide text-muted">
            <tr>
              {["Order ID", "Pages", "Copies", "Amount", "Status", "Action"].map((h) => (
                <th
                  key={h}
                  scope="col"
                  className={clsx(
                    "px-3 py-3 font-semibold sm:px-4",
                    h === "Action" && "text-right",
                    (h === "Pages" || h === "Copies") && "hidden sm:table-cell",
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.ref} className="hover:bg-brand-50/40">
                <th scope="row" className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                  {o.ref}
                  <span className="block text-xs font-normal text-muted sm:hidden">
                    {o.pages}pp · {o.options.copies}×
                  </span>
                </th>
                <td className="hidden px-4 py-3 sm:table-cell">{o.pages}</td>
                <td className="hidden px-4 py-3 sm:table-cell">{o.options.copies}</td>
                <td className="px-3 py-3 font-medium sm:px-4">{formatINR(o.totalPaise)}</td>
                <td className="px-3 py-3 sm:px-4">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-3 py-3 text-right sm:px-4">
                  <Link
                    href={`/shop/orders/${o.ref}`}
                    aria-label={`View order ${o.ref}`}
                    className="inline-flex min-h-10 items-center rounded-lg border border-line px-4 font-semibold text-brand-800 hover:border-brand-600 hover:bg-brand-50"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
