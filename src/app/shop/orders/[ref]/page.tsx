import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderDetailView } from "@/components/shop/order-detail-view";

export const metadata: Metadata = { title: "Order details" };

// Orders live in the browser store in this prototype; any ref renders client-side.
export function generateStaticParams() {
  return ["QP-1025", "QP-1024", "QP-1023", "QP-1022", "QP-1021"].map((ref) => ({ ref }));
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
      <OrderDetailView />
    </Suspense>
  );
}
