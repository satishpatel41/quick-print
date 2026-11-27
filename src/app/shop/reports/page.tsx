import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { Card, EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return (
    <main className="space-y-5 p-4 md:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Reports</h1>
      <Card>
        <EmptyState icon={<BarChart3 className="size-7" />} title="Reports are coming">
          Order completion, payment success and preparation time will appear here (milestone M10).
        </EmptyState>
      </Card>
    </main>
  );
}
