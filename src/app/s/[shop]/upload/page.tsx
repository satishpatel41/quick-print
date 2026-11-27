import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UploadView } from "@/components/customer/upload-view";
import { DEMO_SHOP, getShop } from "@/lib/shop";

export const metadata: Metadata = { title: "Upload files" };

export function generateStaticParams() {
  return [{ shop: DEMO_SHOP.slug }];
}

export default async function Page(props: PageProps<"/s/[shop]/upload">) {
  const shop = getShop((await props.params).shop);
  if (!shop) notFound();
  return <UploadView shop={shop} />;
}
