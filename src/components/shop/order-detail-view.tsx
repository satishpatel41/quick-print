"use client";

import clsx from "clsx";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Files,
  Layers,
  Palette,
  Phone,
  Printer,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { DocThumb } from "@/components/art";
import { StatusBadge } from "@/components/shop/orders-table";
import { Button, buttonClasses, Card, EmptyState, PageHeader } from "@/components/ui";
import { nextStaffAction, statusPresentation } from "@/lib/order-status";
import { formatINR } from "@/lib/pricing";
import { COLOR_LABEL, PAPER_LABEL, SIDES_LABEL } from "@/lib/shop";
import { transitionOrder, useHydrated, useOrder } from "@/lib/store";

function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-3 py-2">
      <span className="text-muted" aria-hidden>
        {icon}
      </span>
      <dt className="w-32 shrink-0 text-muted">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

export function OrderDetailView() {
  const { ref } = useParams<{ ref: string }>();
  const hydrated = useHydrated();
  const order = useOrder(ref);
  const [fileIndex, setFileIndex] = useState(0);
  const [showFiles, setShowFiles] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const back = (
    <Link href="/shop/orders" aria-label="Back to orders" className="grid size-11 place-items-center rounded-full hover:bg-brand-50">
      <ArrowLeft className="size-5" />
    </Link>
  );

  if (!hydrated) {
    return (
      <>
        <PageHeader title="Order Details" left={back} />
        <p role="status" className="p-6 text-muted">
          Loading order…
        </p>
      </>
    );
  }
  if (!order) {
    return (
      <>
        <PageHeader title="Order Details" left={back} />
        <EmptyState icon={<Files className="size-7" />} title={`Order ${ref} not found`}>
          <Link href="/shop/orders" className={`${buttonClasses("primary")} mt-4`}>
            Back to orders
          </Link>
        </EmptyState>
      </>
    );
  }

  const next = nextStaffAction(order.status);
  const canCancel = ["submitted", "queued", "ready"].includes(order.status);
  const file = order.files[Math.min(fileIndex, order.files.length - 1)];

  function move(to: Parameters<typeof transitionOrder>[1]) {
    const r = transitionOrder(order!.ref, to);
    setMessage(
      r.ok
        ? `${order!.ref} moved to “${statusPresentation(to).label}”.`
        : "That change isn't allowed from the order's current status. The page has been refreshed.",
    );
    setConfirmCancel(false);
  }

  return (
    <>
      <PageHeader
        title="Order Details"
        left={back}
        right={null}
      />
      <main className="space-y-5 p-4 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-extrabold tracking-tight">{order.ref}</h2>
            <StatusBadge status={order.status} />
          </div>
          {next && (
            <Button onClick={() => move(next.to)} className="min-w-44">
              {next.label}
            </Button>
          )}
        </div>
        <p className="-mt-3 text-lg text-muted">
          {formatINR(order.totalPaise)} • {order.pages * order.options.copies} pages •{" "}
          {order.options.copies} {order.options.copies === 1 ? "copy" : "copies"}
        </p>

        <p role="status" aria-live="polite" className={clsx("text-sm font-medium text-brand-800", !message && "sr-only")}>
          {message}
        </p>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
          <Card className="p-5">
            <dl className="divide-y divide-line">
              <Detail icon={<Phone className="size-5" />} label="Customer">
                {order.customerPhone}
                {order.customerName && <span className="block text-sm font-normal text-muted">{order.customerName}</span>}
              </Detail>
              <Detail icon={<Palette className="size-5" />} label="Print Type">
                {COLOR_LABEL[order.options.colorMode]}
              </Detail>
              <Detail icon={<FileText className="size-5" />} label="Paper Size">
                {PAPER_LABEL[order.options.paperSize]}
              </Detail>
              <Detail icon={<Layers className="size-5" />} label="Sides">
                {SIDES_LABEL[order.options.sides]}
              </Detail>
              <Detail icon={<Copy className="size-5" />} label="Copies">
                {order.options.copies}
              </Detail>
              <Detail icon={<Wallet className="size-5" />} label="Payment">
                {order.paymentStatus === "paid" ? "Paid" : "Pay at counter"}
                <span className="block text-sm font-normal text-muted">
                  Print {formatINR(order.printChargesPaise)} + fee {formatINR(order.serviceFeePaise)}
                </span>
              </Detail>
              <Detail icon={<Files className="size-5" />} label="Uploaded Files">
                {order.files.length} {order.files.length === 1 ? "file" : "files"}
                <button
                  type="button"
                  onClick={() => setShowFiles((s) => !s)}
                  aria-expanded={showFiles}
                  aria-controls="file-list"
                  className="ml-3 text-sm font-semibold text-blue-700 hover:underline"
                >
                  {showFiles ? "Hide Files" : "View Files"} →
                </button>
              </Detail>
            </dl>
            {showFiles && (
              <ul id="file-list" className="mt-2 space-y-1 rounded-xl bg-brand-50 p-3 text-sm">
                {order.files.map((f) => (
                  <li key={f.id} className="flex justify-between gap-3">
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 text-muted">
                      {f.pages} {f.pages === 1 ? "page" : "pages"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="flex flex-col p-5">
            <h3 className="sr-only">File preview</h3>
            <div className="rounded-xl bg-zinc-50 p-4">
              <ul className="flex gap-3 overflow-x-auto p-1.5" aria-label="Uploaded files">
                {order.files.map((f, i) => (
                  <li key={f.id} className="w-28 shrink-0">
                    <button
                      type="button"
                      aria-label={`Preview ${f.name}`}
                      aria-pressed={i === fileIndex}
                      onClick={() => setFileIndex(i)}
                      className={clsx("block w-full rounded-lg ring-offset-2", i === fileIndex && "ring-2 ring-brand-700")}
                    >
                      <DocThumb file={f} />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  aria-label="Previous file"
                  disabled={fileIndex === 0}
                  onClick={() => setFileIndex((i) => i - 1)}
                  className="grid size-11 place-items-center rounded-lg border border-line bg-white disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="min-w-12 text-center text-sm font-semibold" aria-live="polite">
                  {Math.min(fileIndex, order.files.length - 1) + 1}/{order.files.length}
                </span>
                <button
                  type="button"
                  aria-label="Next file"
                  disabled={fileIndex >= order.files.length - 1}
                  onClick={() => setFileIndex((i) => i + 1)}
                  className="grid size-11 place-items-center rounded-lg border border-line bg-white disabled:opacity-40"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
              <p className="mt-2 truncate text-center text-sm text-muted">
                {file.name} · {file.pages} {file.pages === 1 ? "page" : "pages"}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <Button variant="outline" disabled aria-describedby="pdf-note">
                <Download className="size-5" aria-hidden /> Download PDF
              </Button>
              <Button disabled={order.status !== "queued"} onClick={() => move("printing")}>
                <Printer className="size-5" aria-hidden /> Print Order
              </Button>
            </div>
            <p id="pdf-note" className="mt-2 text-right text-xs text-muted">
              Print-ready PDF download arrives with the PDF pipeline (milestone M6).
            </p>
          </Card>
        </div>

        {canCancel && (
          <div className="flex flex-wrap items-center gap-3">
            {confirmCancel ? (
              <>
                <span className="font-medium">Cancel {order.ref}?</span>
                <Button variant="danger" onClick={() => move("cancelled")}>
                  Yes, cancel order
                </Button>
                <Button variant="outline" onClick={() => setConfirmCancel(false)}>
                  Keep order
                </Button>
              </>
            ) : (
              <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                Cancel Order
              </Button>
            )}
          </div>
        )}
      </main>
    </>
  );
}
