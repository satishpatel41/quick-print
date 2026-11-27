import type { Metadata } from "next";
import { ShopShell } from "@/components/shop/shop-shell";

export const metadata: Metadata = { title: { default: "Shop dashboard", template: "%s · Shop · QuickPrint" } };

export default function ShopLayout({ children }: LayoutProps<"/shop">) {
  return <ShopShell>{children}</ShopShell>;
}
