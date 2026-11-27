"use client";

import { LiveSwitch } from "@/components/shop/dashboard-view";
import { Button, Card } from "@/components/ui";
import { DEMO_SHOP } from "@/lib/shop";
import { resetPrototypeData } from "@/lib/store";

export function SettingsView() {
  return (
    <main className="space-y-5 p-4 md:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>

      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">Accepting online orders</h2>
            <p className="text-sm text-muted">Pause this when you&apos;re closed or too busy. Customers see a clear message.</p>
          </div>
          <LiveSwitch />
        </div>
        <dl className="grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Shop</dt>
            <dd className="font-semibold">{DEMO_SHOP.name}</dd>
          </div>
          <div>
            <dt className="text-muted">Hours</dt>
            <dd className="font-semibold">{DEMO_SHOP.hoursLabel}</dd>
          </div>
          <div>
            <dt className="text-muted">Limits</dt>
            <dd className="font-semibold">
              {DEMO_SHOP.limits.maxFiles} files · {Math.round(DEMO_SHOP.limits.maxFileBytes / 1024 / 1024)} MB each · {DEMO_SHOP.limits.maxCopies} copies
            </dd>
          </div>
        </dl>
        <p className="text-xs text-muted">Hours, limits, payment methods and retention become editable in milestone M2.</p>
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="font-bold">Prototype data</h2>
        <p className="text-sm text-muted">Orders in this prototype are stored in this browser only. Reset to the sample orders any time.</p>
        <Button variant="outline" onClick={resetPrototypeData}>
          Reset sample data
        </Button>
      </Card>
    </main>
  );
}
