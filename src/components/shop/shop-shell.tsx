"use client";

import clsx from "clsx";
import { BarChart3, ClipboardList, IndianRupee, LayoutDashboard, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { BrandLogo } from "@/components/ui";

const NAV = [
  { href: "/shop", label: "Dashboard", icon: LayoutDashboard },
  { href: "/shop/orders", label: "Orders", icon: ClipboardList },
  { href: "/shop/pricing", label: "Pricing", icon: IndianRupee },
  { href: "/shop/settings", label: "Settings", icon: Settings },
  { href: "/shop/reports", label: "Reports", icon: BarChart3 },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/shop" ? pathname === "/shop" : pathname === href || pathname.startsWith(`${href}/`);
}

function DesktopNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Shop" className="flex-1 space-y-1 px-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition",
              active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Shop" className="flex gap-1 overflow-x-auto px-3 pb-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium",
              active ? "bg-white text-brand-900" : "bg-white/10 text-white",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// usePathname is request-time data under Cache Components, so it lives behind Suspense
// with a static fallback (links render immediately; the active highlight follows).
function ActiveDesktopNav() {
  return <DesktopNav pathname={usePathname()} />;
}
function ActiveMobileNav() {
  return <MobileNav pathname={usePathname()} />;
}

export function ShopShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      {/* Desktop / tablet sidebar */}
      <aside className="hidden bg-brand-900 text-white md:sticky md:top-0 md:flex md:h-dvh md:flex-col">
        <div className="px-5 pb-6 pt-6">
          <BrandLogo light />
          <p className="mt-1 pl-[3.25rem] text-xs text-white/70">Shop Dashboard</p>
        </div>
        <Suspense fallback={<DesktopNav pathname="" />}>
          <ActiveDesktopNav />
        </Suspense>
        <div className="p-3">
          <Link
            href="/"
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium text-white/80 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-5" aria-hidden />
            Logout
          </Link>
        </div>
      </aside>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 bg-brand-900 text-white md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <BrandLogo light />
          <Link href="/" aria-label="Logout" className="grid size-11 place-items-center rounded-full hover:bg-white/10">
            <LogOut className="size-5" />
          </Link>
        </div>
        <Suspense fallback={<MobileNav pathname="" />}>
          <ActiveMobileNav />
        </Suspense>
      </header>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
