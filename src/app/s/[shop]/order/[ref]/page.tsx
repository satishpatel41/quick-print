import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderPlacedView } from "@/components/customer/order-views";
import { DEMO_SHOP } from "@/lib/shop";

export const metadata: Metadata = { title: "Order placed" };

// Orders are created at runtime in the prototype; any ref renders client-side from the store.
export function generateStaticParams() {
  return [{ shop: DEMO_SHOP.slug, ref: "QP-1025" }];
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-10 text-center text-muted">
          Loading your order…
        </p>
      }
    >
      <OrderPlacedView />
    </Suspense>
  );
}
