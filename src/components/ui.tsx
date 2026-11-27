import clsx from "clsx";
import { Loader2, Printer } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Tone } from "@/lib/order-status";

/* ---------- Button ---------- */

type ButtonVariant = "primary" | "outline" | "ghost" | "danger";

export const buttonClasses = (variant: ButtonVariant = "primary", full = false) =>
  clsx(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition",
    "disabled:cursor-not-allowed disabled:opacity-50",
    full && "w-full",
    variant === "primary" && "bg-brand-700 text-white shadow-sm hover:bg-brand-800 active:bg-brand-900",
    variant === "outline" &&
      "border border-line bg-white text-ink hover:border-brand-600 hover:text-brand-800",
    variant === "ghost" && "text-brand-800 hover:bg-brand-50",
    variant === "danger" && "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  );

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  full?: boolean;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  full,
  loading,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={clsx(buttonClasses(variant, full), className)}
    >
      {loading && <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />}
      {children}
    </button>
  );
}

/* ---------- Card ---------- */

export function Card({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "section";
}) {
  return (
    <Tag
      className={clsx(
        "rounded-[var(--radius-card)] border border-line bg-white shadow-[0_1px_2px_rgba(20,32,26,0.04),0_8px_24px_-12px_rgba(20,32,26,0.12)]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/* ---------- Status badge (never colour-only: always has text + dot) ---------- */

const TONES: Record<Tone, string> = {
  green: "bg-brand-100 text-brand-800",
  blue: "bg-blue-100 text-blue-800",
  orange: "bg-orange-100 text-orange-800",
  purple: "bg-violet-100 text-violet-800",
  gray: "bg-zinc-100 text-zinc-700",
  red: "bg-red-100 text-red-800",
};

const DOTS: Record<Tone, string> = {
  green: "bg-brand-600",
  blue: "bg-blue-600",
  orange: "bg-orange-500",
  purple: "bg-violet-600",
  gray: "bg-zinc-500",
  red: "bg-red-600",
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        TONES[tone],
      )}
    >
      <span className={clsx("size-1.5 rounded-full", DOTS[tone])} aria-hidden />
      {children}
    </span>
  );
}

/* ---------- Brand ---------- */

export function BrandLogo({ size = "md", light = false }: { size?: "md" | "lg"; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={clsx(
          "grid place-items-center rounded-xl",
          size === "lg" ? "size-14" : "size-10",
          light ? "bg-white text-brand-800" : "bg-brand-700 text-white",
        )}
      >
        <Printer className={size === "lg" ? "size-8" : "size-6"} aria-hidden />
      </span>
      <span className="leading-tight">
        <span className={clsx("block font-extrabold tracking-tight", size === "lg" ? "text-3xl" : "text-xl", light ? "text-white" : "text-ink")}>
          QuickPrint
        </span>
      </span>
    </span>
  );
}

/* ---------- Misc ---------- */

export function PageHeader({
  title,
  left,
  right,
}: {
  title: string;
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-white/95 px-2 backdrop-blur">
      <div className="flex w-12 justify-start">{left}</div>
      <h1 className="flex-1 text-center text-lg font-bold">{title}</h1>
      <div className="flex w-12 justify-end">{right}</div>
    </header>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <div className="grid size-14 place-items-center rounded-full bg-brand-50 text-brand-700">{icon}</div>
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
}
