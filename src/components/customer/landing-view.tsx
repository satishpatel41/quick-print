"use client";

import { ArrowRight, Check, Clock, Store } from "lucide-react";
import Link from "next/link";
import { PrinterIllustration } from "@/components/art";
import { BrandLogo, buttonClasses, Button } from "@/components/ui";
import type { ShopConfig } from "@/lib/shop";
import { useOrdersState } from "@/lib/store";

const POINTS = ["Upload Documents", "Pay Securely", "Collect Prints"];

export function LandingView({ shop }: { shop: ShopConfig }) {
  const { acceptingOrders } = useOrdersState();

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-8 pt-8">
      <div className="flex flex-col gap-1">
        <BrandLogo size="lg" />
        <p className="mt-1 text-sm font-medium text-muted">Print • Pay • Collect</p>
      </div>

      <div className="mt-8 text-center">
        <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight">
          Your Local
          <br />
          Print Shop,
          <br />
          Online
        </h1>
        <p className="mt-3 text-muted">Scan the QR code at shop or open the link</p>
      </div>

      <div className="mt-5 flex flex-col items-center gap-1">
        <div
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${
            acceptingOrders ? "bg-brand-100 text-brand-800" : "bg-orange-100 text-orange-800"
          }`}
        >
          <Store className="size-4" aria-hidden />
          {shop.name}
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <Clock className="size-4" aria-hidden />
          {acceptingOrders ? shop.hoursLabel : "Not accepting orders right now"}
        </p>
      </div>

      <div className="mt-4 flex justify-center">
        <PrinterIllustration />
      </div>

      <ul className="-mt-4 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
        {POINTS.map((p) => (
          <li key={p} className="flex items-center gap-3 py-1.5 font-medium">
            <Check className="size-5 text-brand-700" strokeWidth={3} aria-hidden />
            {p}
          </li>
        ))}
      </ul>

      <div className="mt-6">
        {acceptingOrders ? (
          <Link href={`/s/${shop.slug}/upload`} className={buttonClasses("primary", true)}>
            Get Started <ArrowRight className="size-5" aria-hidden />
          </Link>
        ) : (
          <>
            <Button full disabled>
              Get Started
            </Button>
            <p role="status" className="mt-3 text-center text-sm text-orange-800">
              {shop.name} isn&apos;t accepting online orders right now. Please check back soon or
              visit the counter.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
