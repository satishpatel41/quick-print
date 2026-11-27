"use client";

import {
  AlertCircle,
  ArrowLeft,
  CloudUpload,
  Copy,
  FileText,
  Layers,
  Minus,
  Palette,
  Plus,
  Store,
  X,
} from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { DocThumb } from "@/components/art";
import { Button, buttonClasses, Card, PageHeader } from "@/components/ui";
import { computeQuote, formatINR, PricingError } from "@/lib/pricing";
import {
  COLOR_LABEL,
  PAPER_LABEL,
  resolveOptions,
  SIDES_LABEL,
  supportedOptions,
  type ShopConfig,
} from "@/lib/shop";
import {
  addDraftFiles,
  loadSampleFiles,
  removeDraftFile,
  setDraftOptions,
  useDraft,
} from "@/lib/store";
import type { FileMeta, PrintOptions } from "@/lib/types";

/* ---------- client-side pre-checks (the server re-validates everything) ---------- */

type Inspected =
  | { ok: true; meta: FileMeta; previewUrl?: string }
  | { ok: false; name: string; message: string };

async function inspectFile(file: File, shop: ShopConfig): Promise<Inspected> {
  const fail = (message: string): Inspected => ({ ok: false, name: file.name, message });
  if (file.size === 0) return fail("is empty.");
  if (file.size > shop.limits.maxFileBytes) {
    return fail(`is larger than ${Math.round(shop.limits.maxFileBytes / 1024 / 1024)} MB.`);
  }
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const isPdf = head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46;
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const id = crypto.randomUUID();

  if (isJpeg || isPng) {
    return {
      ok: true,
      previewUrl: URL.createObjectURL(file),
      meta: { id, name: file.name, kind: "image", pages: 1, sizeBytes: file.size },
    };
  }
  if (isPdf) {
    const text = new TextDecoder("latin1").decode(await file.arrayBuffer());
    if (/\/Encrypt\b/.test(text)) return fail("is password-protected. Remove the password and try again.");
    const count = (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
    return { ok: true, meta: { id, name: file.name, kind: "pdf", pages: Math.max(1, count), sizeBytes: file.size } };
  }
  return fail("isn't a PDF, JPG or PNG. Word and PowerPoint files: save as PDF first.");
}

/* ---------- small pieces ---------- */

function SelectRow({
  icon,
  label,
  value,
  onChange,
  options,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="flex min-h-14 items-center gap-3 px-4 py-2">
      <span className="text-muted" aria-hidden>
        {icon}
      </span>
      <label htmlFor={id} className="flex-1 font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-40 rounded-lg border border-line bg-white px-3 text-sm font-medium"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function CopiesRow({ value, max }: { value: number; max: number }) {
  return (
    <div className="flex min-h-14 items-center gap-3 px-4 py-2">
      <Copy className="size-5 text-muted" aria-hidden />
      <span id="copies-label" className="flex-1 font-medium">
        Copies
      </span>
      <div role="group" aria-labelledby="copies-label" className="flex items-center overflow-hidden rounded-lg border border-line">
        <button
          type="button"
          aria-label="Decrease copies"
          disabled={value <= 1}
          onClick={() => setDraftOptions({ copies: value - 1 })}
          className="grid size-11 place-items-center hover:bg-brand-50 disabled:opacity-40"
        >
          <Minus className="size-4" />
        </button>
        <output aria-live="polite" className="grid w-10 place-items-center text-sm font-semibold">
          {value}
        </output>
        <button
          type="button"
          aria-label="Increase copies"
          disabled={value >= max}
          onClick={() => setDraftOptions({ copies: value + 1 })}
          className="grid size-11 place-items-center hover:bg-brand-50 disabled:opacity-40"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

/* ---------- view ---------- */

export function UploadView({ shop }: { shop: ShopConfig }) {
  const draft = useDraft();
  const inputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const opts = supportedOptions(shop);
  const pages = draft.files.reduce((n, f) => n + f.pages, 0);

  let totalLabel: string | null = null;
  try {
    if (pages > 0) totalLabel = formatINR(computeQuote({ pages, options: draft.options }, shop).totalPaise);
  } catch (e) {
    if (!(e instanceof PricingError)) throw e;
  }

  async function handleFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (files.length === 0) return;
    setBusy(true);
    const problems: string[] = [];
    const accepted: FileMeta[] = [];
    const previews: Record<string, string> = {};
    let room = shop.limits.maxFiles - draft.files.length;
    for (const f of files) {
      if (room <= 0) {
        problems.push(`${f.name} wasn't added: you can upload up to ${shop.limits.maxFiles} files per order.`);
        continue;
      }
      const r = await inspectFile(f, shop);
      if (!r.ok) {
        problems.push(`${r.name} ${r.message}`);
        continue;
      }
      accepted.push(r.meta);
      if (r.previewUrl) previews[r.meta.id] = r.previewUrl;
      room -= 1;
    }
    if (accepted.length) addDraftFiles(accepted, previews);
    setErrors(problems);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function change(field: "paperSize" | "colorMode" | "sides", value: string) {
    const next = resolveOptions(shop, { ...draft.options, [field]: value } as PrintOptions, field);
    setDraftOptions(next);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader
        title="Upload Files"
        left={
          <Link href={`/s/${shop.slug}`} aria-label="Back" className="grid size-11 place-items-center rounded-full hover:bg-brand-50">
            <ArrowLeft className="size-5" />
          </Link>
        }
        right={
          <span className="grid size-11 place-items-center text-brand-700" title={shop.name}>
            <Store className="size-6" aria-label={shop.name} />
          </span>
        }
      />

      <main className="flex-1 space-y-5 p-4 pb-32">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose PDF, JPG or PNG files"
          onChange={(e) => e.target.files && void handleFiles(e.target.files)}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
            dragging ? "border-brand-600 bg-brand-100" : "border-brand-200 bg-brand-50/60 hover:bg-brand-50"
          }`}
        >
          <CloudUpload className="size-12 text-brand-700" aria-hidden />
          <span className="mt-1 text-lg font-semibold">{busy ? "Checking files…" : "Upload PDF or Images"}</span>
          <span className="text-sm text-muted">PDF, JPG, PNG · up to {Math.round(shop.limits.maxFileBytes / 1024 / 1024)} MB each</span>
        </button>

        {errors.length > 0 && (
          <div role="alert" className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {errors.map((e) => (
              <p key={e} className="flex gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {e}
              </p>
            ))}
          </div>
        )}

        {draft.files.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 px-6 py-8 text-center">
            <FileText className="size-8 text-brand-700" aria-hidden />
            <p className="font-semibold">No files yet</p>
            <p className="text-sm text-muted">Add the documents you want printed. You can mix PDFs and photos.</p>
            <Button variant="outline" onClick={loadSampleFiles}>
              Try with sample files
            </Button>
          </Card>
        ) : (
          <>
            <ul className="grid grid-cols-3 gap-3" aria-label="Files in this order">
              {draft.files.map((f) => (
                <li key={f.id} className="relative">
                  <DocThumb file={f} previewUrl={draft.previews[f.id]} />
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => removeDraftFile(f.id)}
                    className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full bg-ink text-white shadow ring-2 ring-white"
                  >
                    <X className="size-4" />
                  </button>
                  <p className="mt-1.5 truncate text-xs font-medium" title={f.name}>
                    {f.name}
                  </p>
                  <p className="text-xs text-muted">
                    {f.pages} {f.pages === 1 ? "page" : "pages"}
                  </p>
                </li>
              ))}
            </ul>
            <Button variant="outline" full onClick={() => inputRef.current?.click()} disabled={draft.files.length >= shop.limits.maxFiles}>
              <Plus className="size-5" aria-hidden /> Add More Files
            </Button>
            <p className="text-xs text-muted">Page counts are estimated here and re-checked by the server when you order.</p>
          </>
        )}

        <section aria-labelledby="prefs">
          <h2 id="prefs" className="mb-2 text-lg font-bold">
            Print Preferences
          </h2>
          <Card className="divide-y divide-line">
            <SelectRow
              icon={<FileText className="size-5" />}
              label="Paper Size"
              value={draft.options.paperSize}
              onChange={(v) => change("paperSize", v)}
              options={opts.paperSizes.map((v) => ({ value: v, label: PAPER_LABEL[v] }))}
            />
            <SelectRow
              icon={<Palette className="size-5" />}
              label="Print Type"
              value={draft.options.colorMode}
              onChange={(v) => change("colorMode", v)}
              options={opts.colorModes.map((v) => ({ value: v, label: COLOR_LABEL[v] }))}
            />
            <SelectRow
              icon={<Layers className="size-5" />}
              label="Sides"
              value={draft.options.sides}
              onChange={(v) => change("sides", v)}
              options={opts.sides.map((v) => ({ value: v, label: SIDES_LABEL[v] }))}
            />
            <CopiesRow value={draft.options.copies} max={shop.limits.maxCopies} />
          </Card>
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-line bg-white/95 p-4 backdrop-blur">
        {pages > 0 && totalLabel ? (
          <Link href={`/s/${shop.slug}/summary`} className={buttonClasses("primary", true)}>
            Continue · {pages} {pages === 1 ? "page" : "pages"} · {totalLabel}
          </Link>
        ) : (
          <Button full disabled>
            Add a file to continue
          </Button>
        )}
      </div>
    </div>
  );
}
