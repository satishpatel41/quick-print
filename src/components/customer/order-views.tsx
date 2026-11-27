"use client";

import clsx from "clsx";
import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PrinterIllustration, SuccessMark } from "@/components/art";
import { buttonClasses, Card, EmptyState, PageHeader } from "@/components/ui";
import { CUSTOMER_STEPS, statusPresentation } from "@/lib/order-status";
import { formatINR } from "@/lib/pricing";
import { COLOR_LABEL, PAPER_LABEL, SIDES_LABEL } from "@/lib/shop";
import { useHydrated, useOrder } from "@/lib/store";

function useOrderFromRoute() {
  const params = useParams<{ shop: string; ref: string }>();
  const hydrated = useHydrated();
  const order = useOrder(params.ref);
  return { shop: params.shop, ref: params.ref, hydrated, order };
}

function NotFound({ shop }: { shop: string }) {
  return (
    <EmptyState icon={<ArrowLeft className="size-7" />} title="We couldn't find that order">
      <p>It may have been placed on a different device, or the link has expired.</p>
      <Link href={`/s/${shop}`} className={`${buttonClasses("primary")} mt-4`}>
        Back to shop
      </Link>
    </EmptyState>
  );
}

/** "Order Placed!" confirmation screen. */
export function OrderPlacedView() {
  const { shop, hydrated, order } = useOrderFromRoute();

  if (!hydrated) {
    return (
      <p role="status" className="p-10 text-center text-muted">
        Loading your order…
      </p>
    );
  }
  if (!order) return <NotFound shop={shop} />;

  return (
    <main className="flex min-h-dvh flex-col bg-gradient-to-b from-brand-50 via-brand-100 to-brand-200 px-6 pb-8 pt-14 text-center">
      <SuccessMark />
      <h1 className="mt-6 text-4xl font-extrabold tracking-tight">Order Placed!</h1>
      <p className="mt-3 text-muted">Your order number is</p>
      <p
        className="mx-auto mt-3 rounded-2xl bg-brand-200/70 px-8 py-3 text-4xl font-extrabold tracking-wide text-ink"
        aria-label={`Order number ${order.ref}`}
      >
        {order.ref}
      </p>
      <p className="mt-5 text-lg text-ink/80">
        Please collect your prints
        <br />
        from the shop counter.
      </p>
      <p className="mt-2 text-sm text-muted">
        {order.pages * order.options.copies} pages · {formatINR(order.totalPaise)} paid
      </p>
      <Link href={`/s/${shop}/order/${order.ref}/status`} className={`${buttonClasses("primary", true)} mt-8`}>
        View Order Status
      </Link>
      <div className="mt-auto flex justify-center pt-8">
        <PrinterIllustration badge className="max-w-[16rem]" />
      </div>
    </main>
  );
}

/** Live status timeline. Updates when staff change the order (same browser in this prototype). */
export function OrderStatusView() {
  const { shop, hydrated, order } = useOrderFromRoute();
  const back = (
    <Link
      href={order ? `/s/${shop}/order/${order.ref}` : `/s/${shop}`}
      aria-label="Back"
      className="grid size-11 place-items-center rounded-full hover:bg-brand-50"
    >
      <ArrowLeft className="size-5" />
    </Link>
  );

  if (!hydrated) {
    return (
      <div className="min-h-dvh">
        <PageHeader title="Order Status" left={back} />
        <p role="status" className="p-10 text-center text-muted">
          Loading order…
        </p>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="min-h-dvh">
        <PageHeader title="Order Status" left={back} />
        <NotFound shop={shop} />
      </div>
    );
  }

  const cancelled = order.status === "cancelled" || order.status === "refunded" || order.status === "failed";
  const currentIndex = CUSTOMER_STEPS.findIndex((s) => s.statuses.includes(order.status));
  const pres = statusPresentation(order.status);

  return (
    <div className="min-h-dvh">
      <PageHeader title="Order Status" left={back} />
      <main className="space-y-4 p-4">
        <Card className="p-5 text-center">
          <p className="text-sm text-muted">Order</p>
          <p className="text-3xl font-extrabold">{order.ref}</p>
          <p className="mt-1 text-sm text-muted">
            {order.pages * order.options.copies} pages · {PAPER_LABEL[order.options.paperSize]} ·{" "}
            {COLOR_LABEL[order.options.colorMode]} · {SIDES_LABEL[order.options.sides]} · {formatINR(order.totalPaise)}
          </p>
        </Card>

        {cancelled ? (
          <Card className="p-5 text-center" >
            <p role="status" className="font-bold">
              This order is {pres.label.toLowerCase()}.
            </p>
            <p className="mt-1 text-sm text-muted">Please speak to the shop if you have questions.</p>
          </Card>
        ) : (
          <Card className="p-5">
            <ol aria-label="Order progress" className="space-y-0">
              {CUSTOMER_STEPS.map((step, i) => {
                const done = i < currentIndex || order.status === "collected";
                const current = i === currentIndex && order.status !== "collected";
                return (
                  <li key={step.key} className="flex gap-4" aria-current={current ? "step" : undefined}>
                    <div className="flex flex-col items-center">
                      <span
                        className={clsx(
                          "grid size-8 place-items-center rounded-full text-sm font-bold",
                          done && "bg-brand-700 text-white",
                          current && "bg-brand-100 text-brand-800 ring-2 ring-brand-700",
                          !done && !current && "bg-zinc-100 text-zinc-500",
                        )}
                      >
                        {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
                      </span>
                      {i < CUSTOMER_STEPS.length - 1 && (
                        <span className={clsx("my-1 h-8 w-0.5", done ? "bg-brand-700" : "bg-zinc-200")} aria-hidden />
                      )}
                    </div>
                    <div className="pb-6 pt-1">
                      <p className={clsx("font-semibold", !done && !current && "text-muted")}>{step.label}</p>
                      <p className="sr-only">{done ? "Completed" : current ? "Current step" : "Upcoming"}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        )}

        {order.status === "ready" && (
          <p role="status" className="rounded-xl bg-violet-100 p-4 text-center font-semibold text-violet-900">
            Your prints are ready. Show <span className="font-extrabold">{order.ref}</span> at the counter.
          </p>
        )}
      </main>
    </div>
  );
}
