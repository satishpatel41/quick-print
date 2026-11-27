import clsx from "clsx";
import { Check, FileText } from "lucide-react";
import type { FileMeta, SampleKind } from "@/lib/types";

/** Original printer illustration with leaf accents. Decorative only. */
export function PrinterIllustration({
  badge = false,
  className,
}: {
  badge?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 190"
      className={clsx("w-full max-w-xs", className)}
      role="img"
      aria-label=""
      aria-hidden
    >
      {/* leaves */}
      <g fill="#86d3a2">
        <path d="M44 175c-22-30-20-70 6-96 6 38 14 62-6 96z" opacity=".85" />
        <path d="M70 178c-6-34 8-62 36-78 0 34-8 58-36 78z" fill="#5fbf86" />
        <path d="M276 175c22-30 20-70-6-96-6 38-14 62 6 96z" opacity=".85" />
        <path d="M250 178c6-34-8-62-36-78 0 34 8 58 36 78z" fill="#5fbf86" />
      </g>
      {/* paper out */}
      <rect x="112" y="18" width="96" height="70" rx="4" fill="#fff" stroke="#cfd8d3" />
      <g stroke="#b9c4be" strokeWidth="3" strokeLinecap="round">
        <path d="M124 34h72M124 46h72M124 58h52M124 70h64" />
      </g>
      {/* body */}
      <rect x="62" y="84" width="196" height="76" rx="14" fill="#3b4a55" />
      <rect x="62" y="84" width="196" height="26" rx="14" fill="#4b5d69" />
      <rect x="92" y="126" width="136" height="38" rx="6" fill="#fff" />
      <g stroke="#cfd8d3" strokeWidth="3" strokeLinecap="round">
        <path d="M104 138h112M104 150h80" />
      </g>
      <circle cx="238" cy="102" r="5" fill="#5fe08e" />
      <circle cx="222" cy="102" r="5" fill="#9fb0ba" />
      {badge && (
        <g>
          <circle cx="262" cy="150" r="24" fill="#168a44" stroke="#fff" strokeWidth="4" />
          <path d="M251 150l8 8 14-16" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

/** Success mark with decorative spark lines. */
export function SuccessMark() {
  return (
    <div className="relative mx-auto size-32 pop-in" aria-hidden>
      <svg viewBox="0 0 128 128" className="absolute inset-0">
        <g strokeWidth="5" strokeLinecap="round">
          <path d="M22 40l-10-8" stroke="#f5b82e" />
          <path d="M12 62H2" stroke="#2fbf71" />
          <path d="M26 88l-8 8" stroke="#ef6a5b" />
          <path d="M92 18l8-12" stroke="#2fbf71" />
          <path d="M108 40l12-8" stroke="#f5b82e" />
          <path d="M112 62h14" stroke="#4aa8ff" />
          <path d="M104 92l10 8" stroke="#4aa8ff" />
        </g>
      </svg>
      <div className="absolute inset-5 grid place-items-center rounded-full bg-brand-700 text-white shadow-lg">
        <Check className="size-12" strokeWidth={3.5} />
      </div>
    </div>
  );
}

/* ---------- Document thumbnails ---------- */

function SampleArt({ kind }: { kind: SampleKind }) {
  if (kind === "text") {
    return (
      <svg viewBox="0 0 80 100" className="size-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="80" height="100" fill="#fff" />
        <rect x="10" y="10" width="34" height="5" rx="1.5" fill="#44525c" />
        {Array.from({ length: 11 }).map((_, i) => (
          <rect key={i} x="10" y={22 + i * 7} width={i % 4 === 3 ? 38 : 60} height="2.6" rx="1.3" fill="#c3ccd2" />
        ))}
      </svg>
    );
  }
  if (kind === "note") {
    return (
      <svg viewBox="0 0 80 100" className="size-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="80" height="100" fill="#f4efe3" />
        {Array.from({ length: 10 }).map((_, i) => (
          <path
            key={i}
            d={`M8 ${18 + i * 8.5} q6 -4 10 0 t10 0 t10 0 t10 0 t10 0 t10 0`}
            fill="none"
            stroke="#5b6b8c"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 100" className="size-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="80" height="100" fill="#fff" />
      <rect x="8" y="8" width="64" height="8" rx="2" fill="#2d7ff0" />
      <rect x="8" y="22" width="30" height="24" rx="3" fill="#f6b73c" />
      <rect x="42" y="22" width="30" height="24" rx="3" fill="#2fbf71" />
      <circle cx="23" cy="72" r="14" fill="#ef6a5b" />
      <rect x="42" y="56" width="30" height="5" rx="2" fill="#c3ccd2" />
      <rect x="42" y="66" width="30" height="5" rx="2" fill="#c3ccd2" />
      <rect x="42" y="76" width="22" height="5" rx="2" fill="#c3ccd2" />
    </svg>
  );
}

export function DocThumb({
  file,
  previewUrl,
  className,
}: {
  file: Pick<FileMeta, "name" | "kind" | "sample">;
  previewUrl?: string;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "relative aspect-[4/5] overflow-hidden rounded-lg border border-line bg-white shadow-sm",
        className,
      )}
    >
      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
        <img src={previewUrl} alt={`Preview of ${file.name}`} className="size-full object-cover" />
      ) : file.sample ? (
        <SampleArt kind={file.sample} />
      ) : (
        <div className="grid size-full place-items-center bg-zinc-50 text-zinc-400">
          <FileText className="size-8" aria-hidden />
        </div>
      )}
    </div>
  );
}
