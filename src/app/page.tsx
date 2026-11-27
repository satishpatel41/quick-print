import { redirect } from "next/navigation";
import { DEMO_SHOP } from "@/lib/shop";

/** Pilot: one shop. Later this becomes a shop-picker / marketing page. */
export default function Home() {
  redirect(`/s/${DEMO_SHOP.slug}`);
}
