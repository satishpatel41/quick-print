"use client";

import { ArrowLeft, Copy, FileText, Files, Layers, Lock, Palette } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, buttonClasses, Card, EmptyState, PageHeader } from "@/components/ui";
import { computeQuote, formatINR, type Quote } from "@/lib/pricing";
import { normalizeIndianMobile } from "@/lib/phone";
import { COLOR_LABEL, PAPER_LABEL, SIDES_LABEL, type ShopConfig } from "@/lib/shop";
import { placeDraftOrder, setDraftContact, useDraft, useHydrated, useOrdersState } from "@/lib/store";

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-3 px-4 py-2">
      <span className="text-brand-700" aria-hidden>
        {icon}
      </span>
      <span className="flex-1 font-medium">{label}</span>
      <span className="text-right font-semibold">{children}</span>
    </div>
  );
}

export function SummaryView({ shop }: { shop: ShopConfig }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const draft = useDraft();
  const { acceptingOrders } = useOrdersState();
  const [paying, setPaying] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false); // blocks double submission before state flushes

  const pages = draft.files.reduce((n, f) => n + f.pages, 0);
  const back = (
    <Link href={`/s/${shop.slug}/upload`} aria-label="Back" className="grid size-11 place-items-center rounded-full hover:bg-brand-50">
      <ArrowLeft className="size-5" />
    </Link>
  );

  if (!hydrated) {
    return (
      <div className="min-h-dvh">
        <PageHeader title="Order Summary" left={back} />
        <p className="p-6 text-center text-muted" role="status">
          Loading your order…
        </p>
      </div>
    );
  }

  let quote: Quote | null = null;
  if (pages > 0) {
    try {
      quote = computeQuote({ pages, options: draft.options }, shop);
    } catch {
      quote = null;
    }
  }

  if (!quote) {
    return (
      <div className="min-h-dvh">
        <PageHeader title="Order Summary" left={back} />
        <EmptyState icon={<Files className="size-7" />} title="Nothing to print yet">
          <Link href={`/s/${shop.slug}/upload`} className={`${buttonClasses("primary")} mt-4`}>
            Upload files
          </Link>
        </EmptyState>
      </div>
    );
  }

  const mobile = normalizeIndianMobile(draft.phone);
  const phoneInvalid = touched && !mobile;

  async function pay() {
    if (lock.current) return;
    setTouched(true);
    setError(null);
    if (!mobile) return;
    lock.current = true;
    setPaying(true);
    setDraftContact({ phone: mobile });
    await new Promise((r) => setTimeout(r, 900)); // simulated UPI round trip
    const result = placeDraftOrder();
    if (!result.ok) {
      setError(result.message);
      setPaying(false);
      lock.current = false;
      return;
    }
    router.push(`/s/${shop.slug}/order/${result.order.ref}`);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="Order Summary" left={back} />
      <main className="flex-1 space-y-4 p-4 pb-40">
        <Card className="divide-y divide-line">
          <Row icon={<Files className="size-5" />} label="Files">
            {draft.files.length} {draft.files.length === 1 ? "file" : "files"}
            <span className="block text-xs font-normal text-muted">
              ({pages} {pages === 1 ? "page" : "pages"})
            </span>
          </Row>
          <Row icon={<Palette className="size-5" />} label="Print Type">
            {COLOR_LABEL[draft.options.colorMode]}
          </Row>
          <Row icon={<FileText className="size-5" />} label="Paper Size">
            {PAPER_LABEL[draft.options.paperSize]}
          </Row>
          <Row icon={<Layers className="size-5" />} label="Sides">
            {SIDES_LABEL[draft.options.sides]}
          </Row>
          <Row icon={<Copy className="size-5" />} label="Copies">
            {draft.options.copies}
          </Row>
        </Card>

        <Card className="p-4">
          <dl className="space-y-2">
            <div className="flex justify-between">
              <dt className="text-muted">
                Print Charges
                <span className="block text-xs">
                  {quote.printedSides} {quote.printedSides === 1 ? "side" : "sides"} × {formatINR(quote.pricePerSidePaise)}
                </span>
              </dt>
              <dd className="font-semibold">{formatINR(quote.printChargesPaise)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Service Fee</dt>
              <dd className="font-semibold">{formatINR(quote.serviceFeePaise)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="text-xl font-extrabold">Total</dt>
              <dd className="text-2xl font-extrabold text-brand-800">{formatINR(quote.totalPaise)}</dd>
            </div>
          </dl>
        </Card>

        <Card className="space-y-3 p-4">
          <h2 className="font-bold">Pickup details</h2>
          <div>
            <label htmlFor="phone" className="text-sm font-medium">
              Mobile number
            </label>
            <input
              id="phone"
              inputMode="tel"
              autoComplete="tel"
              placeholder="98765 43210"
              value={draft.phone}
              onChange={(e) => setDraftContact({ phone: e.target.value })}
              onBlur={() => draft.phone && setTouched(true)}
              aria-invalid={phoneInvalid || undefined}
              aria-describedby={phoneInvalid ? "phone-error" : "phone-hint"}
              className="mt-1 min-h-12 w-full rounded-xl border border-line px-3 text-base aria-[invalid=true]:border-red-500"
            />
            {phoneInvalid ? (
              <p id="phone-error" role="alert" className="mt-1 text-sm text-red-700">
                Enter a valid 10-digit Indian mobile number.
              </p>
            ) : (
              <p id="phone-hint" className="mt-1 text-xs text-muted">
                The shop uses this to hand over your order.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="name" className="text-sm font-medium">
              Name <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="name"
              autoComplete="name"
              value={draft.name}
              onChange={(e) => setDraftContact({ name: e.target.value })}
              className="mt-1 min-h-12 w-full rounded-xl border border-line px-3 text-base"
            />
          </div>
        </Card>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-line bg-white/95 p-4 backdrop-blur">
        {!acceptingOrders && (
          <p role="alert" className="mb-2 text-center text-sm text-orange-800">
            {shop.name} isn&apos;t accepting orders right now.
          </p>
        )}
        {error && (
          <p role="alert" className="mb-2 text-center text-sm text-red-700">
            {error}
          </p>
        )}
        <Button full loading={paying} disabled={!acceptingOrders} onClick={() => void pay()}>
          {!paying && <Lock className="size-5" aria-hidden />}
          {paying ? "Processing payment…" : `Pay ${formatINR(quote.totalPaise)} & Place Order`}
        </Button>
        <p className="mt-2 text-center text-xs text-muted">
          Secure payment via UPI · <span className="font-medium">Prototype: payment is simulated</span>
        </p>
      </div>
    </div>
  );
}
