import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderStatusView } from "@/components/customer/order-views";
import { DEMO_SHOP } from "@/lib/shop";

export const metadata: Metadata = { title: "Order status" };

export function generateStaticParams() {
  return [{ shop: DEMO_SHOP.slug, ref: "QP-1025" }];
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-10 text-center text-muted">
          Loading order…
        </p>
      }
    >
      <OrderStatusView />
    </Suspense>
  );
}
