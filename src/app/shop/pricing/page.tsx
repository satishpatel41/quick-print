import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { formatINR } from "@/lib/pricing";
import { COLOR_LABEL, DEMO_SHOP, PAPER_LABEL, SIDES_LABEL } from "@/lib/shop";

export const metadata: Metadata = { title: "Pricing" };

export default function Page() {
  return (
    <main className="space-y-5 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Pricing</h1>
        <p className="mt-1 text-muted">
          Your rate card, per printed side. Customers can only choose combinations listed here. Editing rates arrives in milestone M2.
        </p>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <caption className="sr-only">Rate card</caption>
            <thead className="bg-brand-50 text-xs uppercase tracking-wide text-muted">
              <tr>
                {["Paper", "Print type", "Sides", "Price per side"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {DEMO_SHOP.priceRules.map((r) => (
                <tr key={`${r.paperSize}-${r.colorMode}-${r.sides}`}>
                  <td className="px-4 py-3 font-semibold">{PAPER_LABEL[r.paperSize]}</td>
                  <td className="px-4 py-3">{COLOR_LABEL[r.colorMode]}</td>
                  <td className="px-4 py-3">{SIDES_LABEL[r.sides]}</td>
                  <td className="px-4 py-3 font-medium">{formatINR(r.pricePerSidePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-sm text-muted">Service fee per order: {formatINR(DEMO_SHOP.serviceFeePaise)}</p>
    </main>
  );
}
