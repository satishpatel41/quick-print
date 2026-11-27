import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingView } from "@/components/customer/landing-view";
import { DEMO_SHOP, getShop } from "@/lib/shop";

export function generateStaticParams() {
  return [{ shop: DEMO_SHOP.slug }];
}

export async function generateMetadata(props: PageProps<"/s/[shop]">): Promise<Metadata> {
  const shop = getShop((await props.params).shop);
  return { title: shop ? `${shop.name} · Print online` : "Shop not found" };
}

export default async function Page(props: PageProps<"/s/[shop]">) {
  const shop = getShop((await props.params).shop);
  if (!shop) notFound();
  return <LandingView shop={shop} />;
}
