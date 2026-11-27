import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SummaryView } from "@/components/customer/summary-view";
import { DEMO_SHOP, getShop } from "@/lib/shop";

export const metadata: Metadata = { title: "Order summary" };

export function generateStaticParams() {
  return [{ shop: DEMO_SHOP.slug }];
}

export default async function Page(props: PageProps<"/s/[shop]/summary">) {
  const shop = getShop((await props.params).shop);
  if (!shop) notFound();
  return <SummaryView shop={shop} />;
}
