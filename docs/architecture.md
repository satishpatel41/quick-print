# QuickPrint — Architecture & Implementation Plan

**Status:** Draft v0.1 for review. No code has been written.
**Basis:** `CLAUDE.md` plus the eight QuickPrint skills (product, architecture, frontend, backend, pdf, payments, security, testing).
**Date:** 2026-11-27
**Design reference:** `docs/design/quickprint-mock.png`. See §8 for how the mock changes this plan.

---

## 0. Executive summary

QuickPrint is a modular monolith: one Next.js (App Router, TypeScript) app on top of managed Supabase (Postgres, Auth, private Storage). Customers are anonymous guests. Staff authenticate. Files go straight from the phone to private storage, then the server inspects them, quotes them, and builds deterministic print-ready PDFs with pdf-lib and Sharp. A Postgres-backed job table runs the heavy work, so it can move to a worker later without a redesign.

The five things that most shape the build:

1. **Guest ordering with no accounts.** Access is via a hashed guest-session cookie while building the order and a hashed per-order token afterwards. Pickup codes are for display and search only, never authorization.
2. **Server-authoritative everything.** Page counts, prices, payment status and file metadata all come from the server. Quotes are stored and orders copy a snapshot.
3. **Order status and payment status are separate.** The order state machine is one service with a table-driven transition list, an append-only event log, and optimistic concurrency.
4. **Counter payment ships first, online payment second.** This de-risks merchant onboarding and gets a pilot-capable product sooner.
5. **Tenancy from day one.** Every shop-owned row has `shop_id`, child tables use composite foreign keys `(shop_id, id)`, and RLS is deny-by-default as a backstop.

**Milestones M0–M7** give a pilot-capable product with counter payment. **M8** adds online payment. **M9–M10** are hardening and release readiness. Rough size is about 8 focused solo-weeks, to be recalibrated after M2.

### Decisions I need from you before M0 (details in §6.4)

| # | Question | My recommendation |
|---|----------|-------------------|
| Q1 | Print settings per file/item, or one settings set per order? | Per item, with an "apply to all" shortcut |
| Q2 | First pilot weeks: counter payment only, or wait for Razorpay? | Counter first, Razorpay in M8; start merchant onboarding now |
| Q3 | Who is merchant of record for online payments? | The shop's own gateway account (not QuickPrint collecting for shops) |
| Q4 | How do customers learn the order is ready? | Status page polling in MVP; WhatsApp/push after pilot evidence |
| Q5 | Phone number: required, optional, or absent? | Optional name + phone; required only if the shop enables pay-on-collect |
| Q6 | PDF N-up (4 slides per page) in MVP? | Yes, as a stretch inside M5/M6; students ask for it constantly |
| Q7 | DOCX/PPTX uploads? | Not in MVP; show a clear "Save as PDF" message and track rejected-type demand |
| Q8 | Default retention after completion? | 72 hours, shop-configurable 1–30 days |
| Q9 | Hosting? | Vercel + Supabase, both in an India/Mumbai-adjacent region (verify availability and plan limits) |
| Q10 | Real-world shop inputs | I need the pilot shop's rate card, duplex/colour capability, paper sizes, opening hours, and how they print today |

### Deviations and adaptations from the skills pack

- **No new order statuses.** The documented ten statuses are kept. Expiry is a `cancelled` status with a reason code, not a new state.
- **Drafts are not orders.** Pre-checkout work lives in guest sessions, staged files and stored quotes. An order row exists only after the customer confirms.
- **Payment status is stored separately** from order status (payments skill), while the order keeps the documented `paid` / `refunded` statuses as lifecycle markers.

---

## 1. Product scope and MVP

### 1.1 Problem and users

Students and parents want to print documents without queueing at the counter or sending files over WhatsApp. Shopkeepers lose time collecting files, asking about settings, and re-keying details.

| Persona | Needs |
|---|---|
| Parent / student (guest) | Upload on a phone, see a preview and exact price, pay or choose pay-at-counter, get a pickup code, no account |
| Shop operator | Clear queue, print-ready file and exact settings per job, verified payment, one-tap status updates |
| Shop owner/admin | Set rates, supported options, hours, retention; see what happened to money and files |

### 1.2 Assumptions (please confirm or correct)

- One pilot shop; pickup only; INR only; prices are tax-inclusive (GST and invoicing need an accountant's view).
- The shop prints manually from a PC or laptop by opening the downloaded PDF. There is no printer integration.
- Customers are anonymous. Name and phone are optional unless the shop's payment policy needs them.
- Inputs are PDF, JPEG and PNG. Defaults: 25 MB per file, 10 files per order, 100 pages per item, 300 pages per order, all shop-configurable within global caps.
- UI strings are externalised from the start so Gujarati/Hindi can be added without refactoring; English ships first.
- Shop staff accounts are created by the platform team during the pilot, not self-serve.

### 1.3 MVP scope

| In MVP | Out of MVP (backlog) |
|---|---|
| Shop landing page + QR/link entry | Delivery, school/LMS integrations |
| PDF/JPEG/PNG upload, validation, preview | Native apps, printer drivers/auto-print |
| File order, rotate, remove; image→PDF assembly | DOCX/PPTX/HEIC conversion |
| Print options: paper size, B&W/colour, single/double (if shop supports), copies, page range, 1/2/4-up | Per-page rotation, per-page settings |
| Server-generated quote with itemised breakdown | Coupons, GST invoices, tiered pricing UI |
| Counter payment; online payment (Razorpay) in M8 | Wallets, subscriptions |
| Shop queue, order detail, print-ready download, status controls | Realtime queue, multi-printer routing |
| Order status page + pickup code | WhatsApp/SMS/web push notifications |
| Retention and deletion workflow, audit events | Self-serve shop onboarding, platform admin console |

### 1.4 Pilot metrics and where they come from

| Metric | Source |
|---|---|
| Order completion rate | `quotes` created vs `orders` created vs `collected` events |
| Upload failure rate | `uploaded_files.status` / `reject_reason` |
| Payment success rate | `payments` by provider/status |
| Order preparation time | `order_status_events` (queued → ready) |
| Shopkeeper interventions per order | `audit_events` + manual transitions/retries per order |
| Repeat customer rate | Optional salted hash of phone, only if the customer gave one |
| Support incidents | Manual log in pilot; tag in a spreadsheet |
| Rejected-type demand (DOCX etc.) | `reject_reason = unsupported_type` with detected extension bucket |

Metrics are exposed as SQL views (M10), with no third-party analytics receiving file names or contents.

### 1.5 Gaps in the brief worth deciding early

- **DOCX/PPTX** are what students actually hold. Without conversion we will reject many files. Mitigation is clear messaging now and LibreOffice-in-a-worker later, if the metric justifies it.
- **PDF N-up** (handouts) is cheap with pdf-lib page embedding and high value. The skills only list N-up for images.
- **HEIC** photos from iPhones. Sharp's prebuilt binaries often exclude HEIC, so we restrict `accept` types and show a friendly error.
- **Ready notification.** Without it, customers hover. Cheapest MVP answer is the status page plus the pickup code.

---

## 2. Architecture

### 2.1 System context

```
 Customer phone (PWA)            Shop PC/tablet (staff dashboard)
        │ HTTPS                              │ HTTPS
        ▼                                    ▼
 ┌──────────────────────── Next.js app (single deployable) ────────────────────────┐
 │ UI (RSC + client components)  │ Route handlers /api/v1  │ /api/internal (cron)   │
 │ ── modules: shops · uploads · documents · pricing · orders · payments ──         │
 │             jobs · retention · audit · auth/access                               │
 └─────────┬────────────────────┬──────────────────┬──────────────────┬─────────────┘
           │ SQL (pooled)       │ Storage API      │ Auth             │ Provider API + webhooks
           ▼                    ▼                  ▼                  ▼
     Supabase Postgres     Supabase Storage   Supabase Auth     Payment provider
     (+ pg_cron → /api/internal/jobs/run)       (staff only)      (via adapter)
```

### 2.2 Module responsibilities

| Module | Owns |
|---|---|
| `shops` | Shop profile, settings, price rules, staff membership |
| `auth` | Guest sessions, order access tokens, staff session, `requireShopRole` |
| `uploads` | Upload init/complete, staged-file lifecycle, quotas |
| `documents` | Inspection, previews, layout engine, artifact builder (pdf-lib, Sharp) |
| `pricing` | Page-range parsing, sides/layout math, quote computation, rule selection |
| `orders` | Order creation, **state machine**, timeline, expiry |
| `payments` | Provider adapter interface, Razorpay and counter implementations, webhook intake, refunds |
| `jobs` | Postgres-backed job queue, runner, retries, stale-lock recovery |
| `retention` | Staging cleanup, file deletion, PII purge |
| `audit` | Append-only audit events for privileged actions |

**Rules:** route handlers are thin (parse → authorize → call service → map errors). Services own transactions. A module touches only its own tables and calls other modules via their service interface. Provider SDKs never leak outside `payments/providers/*`.

### 2.3 Repo layout

```
src/
  app/
    (customer)/s/[shopSlug]/            landing, new-order wizard
    (customer)/o/[orderId]/             order status page
    (shop)/shop/login
    (shop)/shop/[shopId]/queue | orders/[orderId] | settings | pricing
    api/v1/...                          public + staff route handlers
    api/internal/...                    cron-only (secret-protected)
  modules/<module>/{service.ts, repo.ts, schemas.ts, errors.ts, *.test.ts}
  lib/{env.ts, logger.ts, errors.ts, ids.ts, ratelimit.ts, http.ts}
supabase/migrations/                    SQL migrations (source of truth)
tests/{e2e, integration, fixtures}/
docs/adr/                               ADR-001…
```

### 2.4 Key flows

**Upload and inspection**
1. `POST uploads` with file metadata → server checks shop open, limits, session quota → creates `uploaded_files` rows (`pending_upload`) → returns single-path, short-lived signed upload targets.
2. Browser uploads straight to private Storage (with progress and retry), bypassing serverless body limits.
3. `POST uploads/{id}/complete` → file becomes `uploaded`; an `inspect_file` job is enqueued (deduped).
4. Job: read object → sniff magic bytes → verify size → PDF (`pdf-lib`: encrypted? page count, page sizes) or image (Sharp: dimensions, EXIF orientation, pixel cap) → create image thumbnail → `ready` or `rejected` with a reason code.
5. Client polls the file status; PDF page previews are rendered client-side with pdf.js (lazy-loaded) from an authorized stream, and used for display only.

**Quote → order**
1. `POST quotes` with items and options → server loads `ready` files owned by the session, recomputes pages and price from shop rules, stores a quote (15 min), returns the breakdown.
2. `POST orders` with `Idempotency-Key` + `quoteId` → one transaction: re-check quote validity and `price_version`, create the order, items, item-files and payment row, consume the quote, insert order-created event, enqueue jobs as needed.

**Payment (online)**
1. Order creation returns provider checkout parameters; the server created the provider order with the validated amount.
2. Browser calls verify with the provider's signed response; the server verifies the signature and amount/currency.
3. Webhook arrives separately, idempotent by event ID. Whichever of verify or webhook lands first wins; the other becomes a no-op.
4. On verified payment: one transaction updates the payment, moves the order to `paid`, and inserts `build_artifact` job rows (transactional outbox).

**Artifact build**
`build_artifact` per item: load sources → apply order, rotation, range and layout → write a new PDF via pdf-lib (always rebuilt, never pass-through of the original bytes) → reopen and validate page count and dimensions → store → when all items are ready, system moves `paid → queued`. Retries are idempotent (artifact keyed by item and generator version). After max attempts the order moves to `failed` and surfaces in the shop queue.

### 2.5 Order state machine

Order `status` (documented set): `submitted`, `awaiting_payment`, `paid`, `queued`, `printing`, `ready`, `collected`, `cancelled`, `refunded`, `failed`.
Payment `status` (separate table): `created`, `pending`, `paid`, `failed`, `expired`, `refunded`, `partially_refunded`.

```
Online:   submitted → awaiting_payment → paid → queued → printing → ready → collected
Counter (pay_before_print):  same as online; staff marks paid at the counter
Counter (pay_on_collect):    submitted → queued → printing → ready → collected   (staff marks paid on collect)
Exits:    cancelled (customer / expiry / staff / no-show)   refunded   failed (artifact build died) ↔ retry
```

| From | To | Actor | Guard / side effects |
|---|---|---|---|
| *(new)* | submitted | customer | Active, unexpired quote; files `ready`; idempotency key; creates payment row |
| submitted | awaiting_payment | system | Online, or counter + pay_before_print; sets `expires_at` |
| submitted | queued | system | Counter + pay_on_collect; all artifacts ready |
| awaiting_payment | paid | provider / staff | Verified amount & currency match; counter requires staff `mark-paid`; enqueues build |
| paid | queued | system | All artifacts built and validated |
| queued | printing | staff | — |
| printing | ready | staff | — |
| printing | queued | staff | Undo mis-tap |
| ready | collected | staff | Payment must be `paid` (counter: mark-paid at this step) |
| submitted / awaiting_payment | cancelled | customer / system / staff | Reason code; payment session closed |
| queued | cancelled | staff, customer | Only if unpaid counter order and not yet printing |
| ready | cancelled | staff / system | No-show after `ready_hold_days` (unpaid counter) |
| paid / queued / failed | refunded | owner | Refund succeeded at provider |
| submitted / paid | failed | system | Artifact build exhausted retries |
| failed | prior status | staff / system | Retry returns to the status it failed from |
| cancelled | paid | provider | Only if `cancel_reason = payment_expired` and files not deleted; otherwise auto-refund |

Implementation: one `transitionOrder()` function, table-driven, using a conditional `UPDATE … WHERE status = :expected AND version = :v`, and writing the event row in the same transaction. Invalid or stale transitions return `409`. Tests enumerate the full matrix.

### 2.6 Pricing model

- **Unit:** price per printed side after layout. Rules are keyed `(paper_size, colour_mode, sides, min_sides)`.
- **Capability = price rules.** A combination without an active rule cannot be selected, so there is no separate capability list to drift out of sync.
- Per item, one copy: `selected_pages` (from page range, or image count) → `printed_sides = ceil(selected_pages / layout_k)` where `layout_k ∈ {1,2,4}`; `sheets = single ? sides : ceil(sides/2)`.
- `total_sides = printed_sides × copies`. Pick the rule with the largest `min_sides ≤ total_sides` (**whole-quantity** tiering). `line_total = total_sides × price_per_side_paise`.
- **Money is integer paise; no floating point.** There is no rounding in MVP because all inputs are integers. Order total = sum of lines, raised to `min_order_paise` with an explicit adjustment line.
- `price_version` is a hash of the rules and settings used. An order whose quote's `price_version` no longer matches is rejected (`409 price_changed`) and re-quoted. Orders store a full snapshot, so later price edits never change existing orders.
- The pricing engine and layout engine are pure modules shared by server and client (display) and tested exhaustively. Server output is authoritative.

### 2.7 Files, storage and retention

- Private buckets: `files` (sources, previews) and `artifacts`. Keys are `{shopId}/{fileId}` (random UUIDs); original filenames are sanitized for display only and never used in paths.
- Bucket-level size limit and allowed types are set to the global maximum as a hard backstop.
- **Never exposed:** storage paths, bucket URLs, signed read URLs in logs. Reads go through our authorized routes: previews streamed; large downloads are a `302` to a signed URL with a 60-second TTL, with an audit event.
- Lifecycle:
  - Staged files with no order are deleted after 24 h.
  - Source files and artifacts are deleted `retention_hours` after an order reaches `collected`, `cancelled` or `refunded` (default 72 h).
  - `ready` orders are auto-cancelled as `no_show` after `ready_hold_days` (default 7).
  - Order metadata is kept; customer name/phone are purged after a configurable window (default 90 days).
- Deletion is recorded in `audit_events`; deleted-file access returns `410`.

### 2.8 Identity and access

| Actor | Mechanism |
|---|---|
| Guest (building an order) | Opaque random token in an `httpOnly`, `Secure`, `SameSite=Lax` cookie → `guest_sessions.token_hash` (SHA-256). All staged files and quotes are bound to the session |
| Guest (after order) | 256-bit order token in the status link. First visit exchanges it for a per-order cookie and redirects to a clean URL (token stripped, `Referrer-Policy: no-referrer`). Only the hash is stored |
| Shop staff | Supabase Auth session; `shop_members(shop_id, user_id, role)`; roles `owner ⊃ operator`; helper `requireShopRole(shopId, role)` on every staff route |
| Provider | Webhook signature verification; raw-body handling |
| Cron | `Authorization: Bearer CRON_SECRET` on `/api/internal/*` |

Pickup code (6-char Crockford base32, unique per shop) is displayed and searched by staff but **never** authorizes anything.
CSRF: mutating routes accept only JSON with an `Origin`/`Host` check plus `SameSite=Lax`. Webhooks are exempt and signature-protected.

### 2.9 Tenancy enforcement (defense in depth)

1. Every shop-owned table has `shop_id NOT NULL`.
2. Child tables carry `shop_id` and use **composite FKs** `(shop_id, parent_id) → parent(shop_id, id)`, so a row cannot point at another shop's parent.
3. All data access goes through a `tenantDb(shopId)`-style repo wrapper that requires a shop scope.
4. RLS is enabled on every table with no policies for `anon`/`authenticated`. The server uses the service role, which exists only in server environments. Staff-scoped SELECT policies (`is_shop_member(shop_id)`) are added when/if user-scoped clients or Realtime are introduced.
5. Cross-shop tests exist at the service, API and DB layers, and cross-tenant access returns `404` rather than `403`.

### 2.10 Background jobs

- `processing_jobs` table with `(type, dedupe_key)` uniqueness. Claimed via `UPDATE … WHERE id IN (SELECT … FOR UPDATE SKIP LOCKED)`.
- Types: `inspect_file`, `build_artifact`, `expire_orders`, `sweep_staging`, `sweep_retention`.
- Triggers: run inline after the request (`after()`/`waitUntil`) for low latency, plus a once-a-minute sweeper via Supabase `pg_cron` + `pg_net` hitting `/api/internal/jobs/run` (verify plan limits; host cron is the alternative).
- Retries with backoff, `max_attempts = 3`, stale-lock recovery, `dead` status with an alert. Logs record only an error category, never document contents.
- A `runJob(job)` interface keeps handlers independent of the runner, so a dedicated worker can replace the endpoint later.

### 2.11 Cross-cutting concerns

| Concern | Approach |
|---|---|
| Validation | Zod schemas at every boundary, shared as typed contracts between server and client |
| Errors | `{ error: { code, message, details?, requestId } }`; actionable user messages; no stack traces or secrets |
| Idempotency | `Idempotency-Key` on order and payment creation (stored with request hash); webhooks keyed by provider event ID |
| Rate limits | Per session/IP (Upstash Ratelimit recommended, or a Postgres-based limiter if you prefer fewer dependencies) |
| Logging/observability | Structured JSON logs with request ID; Sentry with scrubbing; `/api/health`; alerts on dead jobs and payment-verification failures |
| Security headers | Strict CSP, `X-Content-Type-Options`, frame denial, `Referrer-Policy`, HSTS |
| Accessibility | WCAG 2.2 AA target; Radix-based shadcn primitives; `aria-live` upload progress; keyboard-complete flows |
| PWA | Manifest + service worker for shell caching only; no offline order creation; never cache API or file responses |
| Config | Zod-validated env; secrets only on the server; separate local / staging / production projects |

### 2.12 Environments and deployment

Local (Supabase CLI + Docker) → staging (separate Supabase project + preview deploys) → production. CI runs lint, typecheck, unit/integration tests, migration checks and Playwright smoke tests. Production uses a paid Supabase tier with backups enabled (free tiers can pause or limit; verify current terms).

---

## 3. Database schema (design-level)

Conventions: `uuid` primary keys (`gen_random_uuid()`), `timestamptz` UTC, money as `integer` paise, enums as `text` + `CHECK` (generated from one TS constant to avoid drift), all shop-owned tables have `shop_id`. DDL below is design-level; final migrations will refine types and indexes.

```sql
-- ── Shops & configuration ────────────────────────────────────────────────
create table shops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null,
  status text not null default 'active' check (status in ('active','suspended')),
  timezone text not null default 'Asia/Kolkata',
  currency char(3) not null default 'INR',
  public_phone text, address text,
  created_at timestamptz not null default now()
);

create table shop_settings (
  shop_id uuid primary key references shops(id),
  accepting_orders boolean not null default true,
  opening_hours jsonb,
  supported_layouts text[] not null default '{1up,2up,4up}',
  layout_margin_mm numeric(4,1) not null default 8,
  layout_gap_mm numeric(4,1) not null default 4,
  max_file_bytes integer not null default 26214400,
  max_files_per_order integer not null default 10,
  max_pages_per_item integer not null default 100,
  max_pages_per_order integer not null default 300,
  max_copies integer not null default 100,
  payment_methods text[] not null default '{counter}',          -- counter | online
  counter_policy text not null default 'pay_on_collect'
    check (counter_policy in ('pay_on_collect','pay_before_print')),
  order_expiry_minutes integer not null default 30,
  ready_hold_days integer not null default 7,
  retention_hours integer not null default 72 check (retention_hours between 1 and 720),
  pii_retention_days integer not null default 90,
  min_order_paise integer not null default 0,
  pickup_instructions text,
  updated_at timestamptz not null default now()
);

create table shop_members (
  shop_id uuid not null references shops(id),
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('owner','operator')),
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

create table shop_price_rules (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id),
  paper_size text not null check (paper_size in ('A3','A4','A5')),
  color_mode text not null check (color_mode in ('bw','color')),
  sides text not null check (sides in ('single','double')),
  min_sides integer not null default 1 check (min_sides >= 1),     -- whole-quantity tier threshold
  price_per_side_paise integer not null check (price_per_side_paise >= 0),
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (shop_id, paper_size, color_mode, sides, min_sides),
  unique (shop_id, id)
);

create table shop_payment_accounts (            -- references only; no secrets in DB
  shop_id uuid not null references shops(id),
  provider text not null,
  mode text not null check (mode in ('test','live')),
  public_key_id text, secret_ref text, webhook_secret_ref text,
  enabled boolean not null default false,
  primary key (shop_id, provider, mode)
);

create table shop_order_counters (
  shop_id uuid primary key references shops(id),
  last_number integer not null default 0
);

-- ── Guest sessions, files, quotes ────────────────────────────────────────
create table guest_sessions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id),
  token_hash bytea not null unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (shop_id, id)
);

create table quotes (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null,
  guest_session_id uuid not null,
  status text not null default 'active' check (status in ('active','consumed','expired')),
  request jsonb not null,                    -- validated items/options as submitted
  result jsonb not null,                     -- computed lines + rule ids used
  subtotal_paise integer not null, adjustment_paise integer not null default 0,
  total_paise integer not null, currency char(3) not null,
  price_version text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  foreign key (shop_id, guest_session_id) references guest_sessions(shop_id, id),
  unique (shop_id, id)
);

-- ── Orders ───────────────────────────────────────────────────────────────
create table orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id),
  order_number integer not null,
  pickup_code text not null,                 -- display/search only
  status text not null check (status in ('submitted','awaiting_payment','paid','queued',
    'printing','ready','collected','cancelled','refunded','failed')),
  failed_from text,                          -- status to return to on retry
  cancel_reason text check (cancel_reason in ('customer_cancelled','payment_expired',
    'staff_cancelled','no_show')),
  quote_id uuid not null,
  guest_session_id uuid not null,
  access_token_hash bytea not null,
  payment_method text not null check (payment_method in ('online','counter')),
  counter_policy text,                       -- snapshot of shop policy at order time
  customer_name text, customer_phone text, customer_note text,
  subtotal_paise integer not null, adjustment_paise integer not null default 0,
  total_paise integer not null, currency char(3) not null,
  price_snapshot jsonb not null,
  expires_at timestamptz,
  queued_at timestamptz, ready_at timestamptz, collected_at timestamptz,
  terminal_at timestamptz,
  files_delete_after timestamptz, files_deleted_at timestamptz,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (shop_id, quote_id) references quotes(shop_id, id),
  foreign key (shop_id, guest_session_id) references guest_sessions(shop_id, id),
  unique (shop_id, id), unique (shop_id, order_number), unique (shop_id, pickup_code),
  unique (quote_id)                           -- one order per quote
);
create index orders_queue_idx on orders (shop_id, status, queued_at);
create index orders_retention_idx on orders (files_delete_after) where files_deleted_at is null;

create table uploaded_files (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null,
  guest_session_id uuid not null,
  order_id uuid,                              -- set when attached to an order
  status text not null check (status in ('pending_upload','uploaded','inspecting',
    'ready','rejected','deleted')),
  reject_reason text check (reject_reason in ('unsupported_type','mime_mismatch','corrupt',
    'encrypted','too_large','too_many_pages','pixel_limit','upload_incomplete')),
  display_name text not null,                 -- sanitized; never used in paths
  declared_mime text, detected_mime text,
  kind text check (kind in ('pdf','image')),
  size_bytes bigint not null, sha256 bytea,
  storage_key text not null unique,           -- internal only
  page_count integer, width_px integer, height_px integer, preview_key text,
  created_at timestamptz not null default now(),
  uploaded_at timestamptz, inspected_at timestamptz, deleted_at timestamptz,
  foreign key (shop_id, guest_session_id) references guest_sessions(shop_id, id),
  foreign key (shop_id, order_id) references orders(shop_id, id),
  unique (shop_id, id)
);
create index uploaded_files_staging_idx on uploaded_files (created_at) where order_id is null;

create table order_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null, order_id uuid not null,
  position smallint not null,
  kind text not null check (kind in ('pdf','image_set')),
  paper_size text not null, color_mode text not null, sides text not null,
  layout text not null check (layout in ('1up','2up','4up')),
  copies smallint not null check (copies >= 1),
  page_range text,                            -- canonical form e.g. '1-3,5'; pdf only
  source_pages integer not null, selected_pages integer not null,
  printed_sides_per_copy integer not null, sheets_per_copy integer not null,
  total_printed_sides integer not null,
  price_rule_id uuid, unit_price_paise integer not null, line_total_paise integer not null,
  foreign key (shop_id, order_id) references orders(shop_id, id) on delete cascade,
  unique (order_id, position), unique (shop_id, id)
);

create table order_item_files (
  shop_id uuid not null, order_item_id uuid not null, file_id uuid not null,
  position smallint not null,
  rotation smallint not null default 0 check (rotation in (0,90,180,270)),
  primary key (order_item_id, position),
  foreign key (shop_id, order_item_id) references order_items(shop_id, id) on delete cascade,
  foreign key (shop_id, file_id) references uploaded_files(shop_id, id)
);

create table order_artifacts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null, order_id uuid not null, order_item_id uuid not null,
  kind text not null default 'print_pdf',
  status text not null check (status in ('building','ready','failed')),
  storage_key text unique, size_bytes bigint, page_count integer, sha256 bytea,
  generator_version text not null,            -- layout algorithm + library versions
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (shop_id, order_id) references orders(shop_id, id),
  foreign key (shop_id, order_item_id) references order_items(shop_id, id),
  unique (order_item_id, kind, generator_version)
);

create table order_status_events (            -- append-only
  id bigint generated always as identity primary key,
  shop_id uuid not null, order_id uuid not null,
  from_status text, to_status text not null,
  actor_type text not null check (actor_type in ('customer','staff','system','provider')),
  actor_id text, reason text, metadata jsonb,
  created_at timestamptz not null default now(),
  foreign key (shop_id, order_id) references orders(shop_id, id)
);

-- ── Payments ─────────────────────────────────────────────────────────────
create table payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null, order_id uuid not null,
  provider text not null check (provider in ('razorpay','counter')),
  status text not null check (status in ('created','pending','paid','failed','expired',
    'refunded','partially_refunded')),
  amount_paise integer not null, currency char(3) not null,
  provider_order_id text, provider_payment_id text,
  method text, failure_code text,
  recorded_by uuid,                           -- staff user for counter payments
  created_at timestamptz not null default now(),
  paid_at timestamptz, verified_at timestamptz,
  foreign key (shop_id, order_id) references orders(shop_id, id),
  unique (shop_id, id)
);
create unique index payments_one_paid_per_order on payments (order_id) where status = 'paid';
create unique index payments_provider_order on payments (provider, provider_order_id)
  where provider_order_id is not null;
create unique index payments_provider_payment on payments (provider, provider_payment_id)
  where provider_payment_id is not null;

create table payment_events (                 -- webhook intake; idempotency ledger
  id uuid primary key default gen_random_uuid(),
  provider text not null, provider_event_id text not null,
  event_type text not null,
  shop_id uuid, payment_id uuid,
  payload_sha256 bytea, summary jsonb,        -- ids/amount/status only; no PII
  outcome text check (outcome in ('applied','duplicate','ignored','rejected','error')),
  error_category text,
  received_at timestamptz not null default now(), processed_at timestamptz,
  unique (provider, provider_event_id)
);

create table refunds (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null, order_id uuid not null, payment_id uuid not null,
  amount_paise integer not null check (amount_paise > 0),
  reason text not null,
  status text not null check (status in ('requested','processing','succeeded','failed')),
  provider_refund_id text unique,
  initiated_by uuid,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (shop_id, payment_id) references payments(shop_id, id)
);

-- ── Platform plumbing ────────────────────────────────────────────────────
create table processing_jobs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid,
  type text not null check (type in ('inspect_file','build_artifact','expire_orders',
    'sweep_staging','sweep_retention')),
  subject_id uuid, dedupe_key text not null, payload jsonb,
  status text not null default 'queued' check (status in ('queued','running','succeeded',
    'failed','dead')),
  attempts smallint not null default 0, max_attempts smallint not null default 3,
  run_after timestamptz not null default now(),
  locked_at timestamptz, locked_by text, last_error_category text,
  created_at timestamptz not null default now(), finished_at timestamptz,
  unique (type, dedupe_key)
);
create index jobs_claim_idx on processing_jobs (status, run_after);

create table idempotency_keys (
  scope text not null, key text not null,
  request_hash bytea not null,
  response_status integer, response_body jsonb,
  created_at timestamptz not null default now(), expires_at timestamptz not null,
  primary key (scope, key)
);

create table audit_events (                   -- append-only (UPDATE/DELETE revoked)
  id bigint generated always as identity primary key,
  shop_id uuid, actor_user_id uuid, actor_type text not null,
  action text not null,                        -- e.g. price_rules.updated, artifact.downloaded, payment.marked_paid
  entity_type text, entity_id text,
  before jsonb, after jsonb, request_id text,
  created_at timestamptz not null default now()
);
create index audit_shop_time_idx on audit_events (shop_id, created_at desc);
```

**RLS:** enabled on every table; no `anon`/`authenticated` policies in MVP. `is_shop_member(shop_id, min_role)` is defined for later use.

**Invariants enforced in the database:** one order per quote; at most one `paid` payment per order; unique `(shop_id, order_number)` and `(shop_id, pickup_code)`; unique provider event IDs; composite tenant FKs everywhere; append-only event and audit tables.

---

## 4. User journeys

### 4.1 Customer

**Happy path (phone, one hand, no account)**
1. Scan the shop QR or open the link → landing: shop name, hours, open/closed state, rate summary, large "Start printing" button.
2. Choose or drop files (PDF/JPEG/PNG, multiple). Each shows progress and then page count and a thumbnail, or a specific rejection reason with a retry or remove action.
3. Arrange: reorder, rotate images, remove files; group photos into an image set with 1/2/4-up layout.
4. Configure per item: paper, B&W/colour, single/double (only if the shop offers it), copies, page range, layout, with an "apply to all" option. The price updates from the server quote, not browser maths.
5. Review: a preview of what will print, an itemised price breakdown, the printer-margin disclaimer, optional name/phone/note, and a payment method choice. Explicit "Place order" with double-click protection.
6. Pay: online checkout, or "Pay at counter" (shop-defined).
7. Confirmation: order number, **pickup code** shown prominently, status timeline, and a bookmarkable link.
8. Status page updates: Preparing → In queue → Printing → Ready for pickup. Show the code at the counter.

**Edge cases handled explicitly**
- Upload interrupted → retry/resume; leaving the page keeps staged files for the session.
- Password-protected, corrupt, mislabeled, oversized, too-many-pages → specific message and next step.
- Shop closes or changes prices mid-flow → `shop_closed` / `price_changed` with a one-tap re-quote.
- Quote expired → re-quote preserving the user's choices.
- Payment fails or is abandoned → retry on the same order until expiry; expired link shows a clear message.
- Paid but the page was closed → the status link restores the state; late payment on an expired order reinstates it.
- Double tap on Place order → idempotency returns the same order.
- Customer cancels before printing starts → allowed per the transition table.

### 4.2 Shopkeeper

**Daily flow (shop PC/tablet)**
1. Sign in (email OTP/magic link or password; decision in M2). The queue opens.
2. A chime and a badge indicate a new order. The queue shows order number, pickup code, item summary, payment badge (Paid / Pay at counter ₹X), age and status.
3. Open an order: files with settings, quote snapshot, payment status, timeline. A **print ticket** view lists each item's exact settings, copies and duplex instructions.
4. Download the print-ready PDF per item (audited), print it, then tap **Start printing → Ready**.
5. Customer arrives with a pickup code → search by code/number → (counter orders) **Mark paid** → **Collected**.
6. Exceptions: **Retry processing** on a failed order, **Cancel**, and owner-only **Refund**.

**Owner/admin**
1. Settings: accepting orders, hours, limits, payment methods and counter policy, retention.
2. Price rules: edit the rate card per paper/colour/sides (tiers later). Changes are audited with before/after and never alter existing orders.
3. Review audit trail and basic daily metrics (post-M10).

### 4.3 System/background
Inspect files; build artifacts; expire unpaid orders; auto-cancel no-shows; sweep staging and expired files; recover stale job locks; alert on dead jobs.

---

## 5. API contracts

### 5.1 Conventions

- Base path `/api/v1`. JSON only. Timestamps are ISO-8601 UTC. Money is integer paise plus `currency`. IDs are UUIDs.
- Success: `{ "data": … }`. Lists: `{ "data": [...], "nextCursor": string|null }` (`?cursor=&limit=`).
- Error: `{ "error": { "code": string, "message": string, "details"?: object, "requestId": string } }`.
- Headers: `X-Request-Id` (response), `Idempotency-Key` (required on order/payment creation), `Retry-After` on 429.
- Auth classes: **public**, **guest** (cookie `qp_gs`), **order** (cookie `qp_ot_<orderId>`), **staff** (Supabase session + role), **provider** (signature), **cron** (secret).
- Mutations require `Content-Type: application/json` and a same-origin `Origin` check.

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `bad_request` | Malformed request |
| 401 | `unauthenticated` | No/invalid session |
| 403 | `forbidden` | Role insufficient within an accessible shop |
| 404 | `not_found` | Missing, or not yours (cross-tenant never reveals existence) |
| 409 | `invalid_transition`, `stale_state`, `quote_expired`, `price_changed`, `shop_closed`, `idempotency_conflict` | State conflicts |
| 410 | `gone` | File or order data deleted by retention |
| 413/422 | `limit_exceeded`, `file_rejected`, `validation_failed` | Limits and validation (with `details.field` and `details.reason`) |
| 422 | `payment_verification_failed` | Signature or amount mismatch |
| 429 | `rate_limited` | Too many requests |
| 5xx | `internal_error`, `unavailable` | Generic message only |

### 5.2 Customer and guest endpoints

| # | Method & path | Auth | Purpose |
|---|---|---|---|
| C1 | `GET /shops/{slug}` | public | Shop config for the landing page and wizard |
| C2 | `POST /shops/{slug}/uploads` | guest (created if absent) | Init uploads; returns signed upload targets |
| C3 | `POST /uploads/{fileId}/complete` | guest | Mark uploaded; enqueue inspection (idempotent) |
| C4 | `GET /shops/{slug}/uploads` | guest | List the session's staged files and statuses |
| C5 | `GET /uploads/{fileId}` | guest | File status, page count, rejection reason |
| C6 | `GET /uploads/{fileId}/content` and `/preview/{n}` | guest | Authorized stream for client previews |
| C7 | `DELETE /uploads/{fileId}` | guest | Remove a staged file |
| C8 | `POST /shops/{slug}/quotes` | guest | Compute and store a quote |
| C9 | `POST /shops/{slug}/orders` | guest + `Idempotency-Key` | Create an order from a quote |
| C10 | `POST /order-access` | public (rate-limited) | Exchange order token → cookie |
| C11 | `GET /orders/{orderId}` | order | Status, timeline, item summary, payment state |
| C12 | `POST /orders/{orderId}/payments/verify` | order | Verify the provider's checkout response |
| C13 | `POST /orders/{orderId}/payments` | order + `Idempotency-Key` | New payment session while awaiting payment |
| C14 | `POST /orders/{orderId}/cancel` | order | Cancel where allowed |

**C1 `GET /shops/{slug}` → 200**
```jsonc
{ "data": {
  "slug": "sunrise-stationers", "name": "Sunrise Stationers", "acceptingOrders": true,
  "hours": { /* by weekday */ }, "currency": "INR",
  "limits": { "maxFileBytes": 26214400, "maxFiles": 10, "maxPagesPerItem": 100, "maxCopies": 100 },
  "acceptedTypes": ["application/pdf", "image/jpeg", "image/png"],
  "options": {
    "paperSizes": ["A4"], "colorModes": ["bw","color"], "sides": ["single","double"],
    "layouts": ["1up","2up","4up"]
  },
  "priceCard": [ { "paperSize":"A4","colorMode":"bw","sides":"single","fromSides":1,"pricePerSidePaise":200 } ],
  "paymentMethods": ["counter","online"], "pickupInstructions": "…"
} }
```

**C2 `POST /shops/{slug}/uploads`**
```jsonc
// request
{ "files": [ { "clientId": "c1", "filename": "notes.pdf", "sizeBytes": 2412331, "declaredMime": "application/pdf" } ] }
// 201
{ "data": { "files": [ { "clientId": "c1", "fileId": "uuid", "status": "pending_upload",
  "upload": { "method": "PUT", "url": "<single-path signed URL>", "headers": { }, "expiresAt": "…" } } ] } }
// per-file refusal appears as { "clientId", "rejected": { "reason": "too_large", "message": "…" } }
```

**C8 `POST /shops/{slug}/quotes`**
```jsonc
// request
{ "paymentMethod": "counter",
  "items": [
    { "clientItemId": "i1", "kind": "pdf",
      "files": [ { "fileId": "uuid", "rotation": 0 } ], "pageRange": "1-3,5",
      "paperSize": "A4", "colorMode": "bw", "sides": "double", "layout": "1up", "copies": 2 },
    { "clientItemId": "i2", "kind": "image_set",
      "files": [ { "fileId": "uuid", "rotation": 90 }, { "fileId": "uuid", "rotation": 0 } ],
      "paperSize": "A4", "colorMode": "color", "sides": "single", "layout": "2up", "copies": 1 }
  ] }
// 200
{ "data": { "quoteId": "uuid", "expiresAt": "…", "currency": "INR", "priceVersion": "…",
  "items": [ { "clientItemId":"i1","sourcePages":12,"selectedPages":4,"printedSidesPerCopy":4,
    "sheetsPerCopy":2,"totalPrintedSides":8,"pricePerSidePaise":150,"lineTotalPaise":1200,"warnings":[] } ],
  "subtotalPaise": 1800, "adjustmentPaise": 0, "totalPaise": 1800 } }
```

**C9 `POST /shops/{slug}/orders`** (`Idempotency-Key: <uuid>`)
```jsonc
// request
{ "quoteId": "uuid", "paymentMethod": "online",
  "customer": { "name": "Riya", "phone": "+91…" }, "note": "Staple please", "acceptedTerms": true }
// 201
{ "data": {
  "order": { "id":"uuid","orderNumber":42,"pickupCode":"K7M2QX","status":"awaiting_payment",
             "totalPaise":1800,"currency":"INR","expiresAt":"…" },
  "payment": { "provider":"razorpay","checkout": { "providerOrderId":"order_…","keyId":"rzp_…",
             "amountPaise":1800,"currency":"INR" } },    // for counter: { "provider":"counter", "instructions":"…" }
  "statusUrl": "/o/<orderId>?t=<token>"                    // token returned once; only its hash is stored
} }
```

**C11 `GET /orders/{orderId}`** returns status, a human label, timeline, item summaries (no file URLs), payment status, pickup code, shop contact and `expiresAt`.

### 5.3 Provider webhook

| Method & path | Auth | Behaviour |
|---|---|---|
| `POST /webhooks/payments/{provider}` | provider signature (raw body) | Verify signature → insert `payment_events` (unique event ID) → apply in a transaction → always respond `200` quickly for known duplicates; respond `4xx` only on bad signature; log outcome |

### 5.4 Staff endpoints (all under `/staff/shops/{shopId}`, auth: staff)

| # | Method & path | Role | Purpose |
|---|---|---|---|
| S1 | `GET /staff/me` | staff | Memberships and roles |
| S2 | `GET /orders?status=&q=&cursor=` | operator | Queue and search by pickup code/number |
| S3 | `GET /orders/{orderId}` | operator | Detail: items, settings, files, snapshot, payment, timeline, artifact status |
| S4 | `POST /orders/{orderId}/transitions` | operator | `{ "to": "printing", "expectedStatus": "queued", "reason"? }` → `200` / `409` |
| S5 | `POST /orders/{orderId}/payments/mark-paid` | operator | Counter payment: `{ "amountPaise", "method": "cash"\|"upi", "reference"? }` (audited) |
| S6 | `POST /orders/{orderId}/refund` | owner | `{ "amountPaise"?, "reason" }` |
| S7 | `GET /orders/{orderId}/artifacts/{id}/download` | operator | `302` to a 60 s signed URL + audit event |
| S8 | `GET /orders/{orderId}/files/{fileId}/download` | operator | Source file; same controls |
| S9 | `POST /orders/{orderId}/retry-processing` | operator | Requeue failed jobs |
| S10 | `GET/PUT /settings` | owner | Shop settings (audited) |
| S11 | `GET/PUT /price-rules` | owner | Replace rate card atomically, validated; before/after audited |
| S12 | `GET /orders/{orderId}/ticket` | operator | Print-friendly job ticket data |

**S4 request/response**
```jsonc
// request
{ "to": "printing", "expectedStatus": "queued" }
// 200
{ "data": { "id":"uuid","status":"printing","version":7 } }
// 409
{ "error": { "code":"invalid_transition","message":"Order is already ready.","details":{"current":"ready"},"requestId":"…" } }
```

### 5.5 Internal (cron)

`POST /api/internal/jobs/run`, `/orders/expire`, `/retention/sweep`: `Bearer CRON_SECRET`, idempotent, bounded batch size.

### 5.6 Default rate limits (tunable)

| Route group | Limit |
|---|---|
| Upload init | 20/min per session, 60/min per IP |
| Quotes | 30/min per session |
| Order creation | 5/min per session; max 3 open unpaid orders per session |
| Order access / verify | 10/min per IP |
| Per-session staged bytes | 150 MB; max 20 staged files |

---

## 6. Risks, dependencies and technical decisions

### 6.1 Risks

| ID | Risk | L / I | Mitigation |
|---|---|---|---|
| R1 | Payment-gateway onboarding delay; platform-as-merchant raises regulatory complexity | H / H | Counter-first pilot; shop's own merchant account; start KYC now; legal/accounting check before online launch |
| R2 | PDF processing memory/time limits on serverless; large files | M / H | Conservative limits (25 MB/100 pp); timeouts; job abstraction ready for a worker; worst-case fixtures in CI |
| R3 | Malicious or malformed PDFs/images (including opening them on the shop PC) | M / H | Always rebuild PDFs; strip JavaScript/OpenAction/annotation actions; Sharp pixel cap; no shelling out; fixtures for pixel bombs, mislabeled files |
| R4 | Preview does not match printed output | M / M | One shared layout module; golden tests against server output; honest printer-margin disclaimer |
| R5 | Mobile upload reliability (flaky networks, iOS quirks, HEIC) | H / M | Direct-to-storage, retries; restricted `accept`; real-device testing; verify resumable-upload support |
| R6 | DOCX/PPTX rejections frustrate the pilot | H / M | Clear "Save as PDF" help; track the metric; conversion worker post-pilot |
| R7 | Counter-pay abuse (spam orders wasting paper) | M / M | Rate limits, order caps, optional phone, operator cancel, Turnstile if observed |
| R8 | Guest link leakage or guessing | L / H | 256-bit token, hash-only storage, token stripped from URL, no-referrer, expiry |
| R9 | Privacy/regulatory (India's DPDP Act, minors' documents, retention) | M / H | Data minimisation; short retention; notice text; **flag for qualified legal review** (no compliance claims) |
| R10 | Pricing mismatch with the shop's real habits (sheets vs sides, blank backs, minimums) | H / M | Validate the rate-card model with the shop in M2/M3; show itemised breakdown; adjustable rules |
| R11 | Shopkeeper workflow fit and adoption | M / H | Shadow the shop; print ticket; chime; minimal clicks; keep walk-ins outside the system |
| R12 | Duplicate/late/out-of-order webhooks; double payment | M / H | Idempotency ledger, one-paid-per-order index, tolerant transitions, refund path |
| R13 | Printer non-printable margins clip content | M / L | Configurable layout margin; fit-to-page defaults; disclosure |
| R14 | Vendor limits (storage, egress, cron, free-tier pausing) | M / M | Paid tiers; verify limits before M0; backups; monitoring |
| R15 | Outage blocks the pilot shop | L / M | Runbook; status page; shop continues walk-ins; fast rollback |
| R16 | Scope creep | H / M | Strict out-of-scope list; ADR gate for new infrastructure |

### 6.2 External dependencies

- Supabase project(s) and a hosting account (staging and production), a domain and shop QR code.
- Payment-provider merchant account with KYC (start in parallel; long lead time).
- Pilot shop inputs: rate card, capabilities, hours, current print workflow, a test device list.
- Sentry, optional Upstash (rate limits), Cloudflare Turnstile (only if abuse appears).
- Legal/accounting review: DPDP notice and retention, GST/invoice treatment, refund terms.

### 6.3 Technical decisions (ADR candidates)

| ADR | Decision | Alternatives considered | Why / trade-off |
|---|---|---|---|
| 001 | Modular monolith, Next.js + Supabase | Microservices; separate API service | Smallest viable system for one shop; clear module seams allow extraction later |
| 002 | Guest sessions + hashed order tokens; staff via Supabase Auth | Mandatory customer accounts; OTP login | Zero friction for customers; costs: no cross-device order history |
| 003 | Direct-to-Storage signed uploads, then server inspection | Upload through route handlers | Avoids serverless body limits and bandwidth; requires post-upload verification |
| 004 | Postgres job table + inline/cron runner | Redis/BullMQ, SQS | No new infrastructure; adequate at pilot volumes; swappable runner |
| 005 | Table-driven order state machine; separate payment status | Ad hoc status updates; single combined status | Auditable, testable; slightly more code up front |
| 006 | Integer paise; price per printed side; whole-quantity tiers; `price_version` | Per-sheet pricing; float maths | Matches shop practice; no rounding bugs; stale-price detection |
| 007 | pdf-lib rebuild (never pass-through) + Sharp normalisation | Pass-through originals; rasterise everything | Safer and smaller output; keeps vector quality; needs sanitisation tests |
| 008 | Client-side pdf.js previews; shared layout module; server is authoritative | Server rasterisation (mupdf/pdfium) | Zero server cost and instant; risk: mobile performance (lazy-load, page caps). Revisit if poor |
| 009 | Service-role server access + `tenantDb` wrapper + composite FKs + deny-all RLS | User-scoped clients with policies only | Fewer moving parts for guests; defense in depth; policies come with Realtime |
| 010 | Payment adapter; shop's own merchant account; test-mode fake provider | Platform-collected payments | Avoids payment-aggregation obligations; per-shop credential references |
| 011 | Retention: 72 h default after terminal state; staging 24 h; PII purge 90 d | Keep until manual deletion | Privacy by default; reprints within 3 days are the common need |
| 012 | Typed SQL layer: SQL migrations (Supabase CLI) as source of truth + Drizzle (or Kysely) over the pooled connection | supabase-js CRUD + RPC | Transactions and tests live in TS; RLS/triggers stay in SQL. Final choice is yours |
| 013 | Route handlers + shared zod contracts + TanStack Query | Server Actions everywhere | Clear, documentable API for uploads, webhooks, tests; Server Actions optional for staff forms |

### 6.4 Open questions (answers shape M0–M3)

Q1–Q10 as listed in §0, plus:
- **Q11.** Staff sign-in: magic link/OTP or email + password? How many staff accounts?
- **Q12.** Should the shop see an "orders ahead" count or promised ready time? (I would not promise ETAs in MVP.)

---

## 7. Implementation roadmap

Sizing: S ≈ 1 day, M ≈ 2–3 days, L ≈ 4–5 days of focused work. Each milestone is one reviewable PR (or a small stack), ends with tests green and docs/ADRs updated, and is demoable. Skills in brackets are the ones I will apply.

| M | Size | Deliverable | Acceptance gate | Skills |
|---|---|---|---|---|
| **M0 Foundations** | M | Next.js strict TS, Tailwind/shadcn, env validation, logger, error envelope, request IDs, CI (lint, typecheck, tests), Supabase local + staging, preview deploy, ADR template + ADR-001…006 | CI green; `/api/health` live on staging; mobile Lighthouse baseline recorded | architecture, testing |
| **M1 Data model & tenancy** | M | Migrations for §3 core tables, RLS deny-all, `tenantDb`, seed for one pilot shop, order-number and pickup-code generators | Cross-shop FK and access tests pass; migrations apply cleanly from empty | architecture, backend, security, testing |
| **M2 Shop config & staff auth** | M | Staff sign-in, `requireShopRole`, settings + price-rule APIs and minimal owner UI, audit events, public `GET /shops/{slug}` | Operator cannot reach owner routes; cross-shop staff denied; price edits audited; **rate card validated with the real shop** | backend, frontend, security |
| **M3 Pricing & layout engines** | M | Pure modules: page-range parser, sides/layout math, tier selection, layout geometry; exhaustive unit tests | 100% of documented rules and rounding cases covered; property tests for page ranges | backend, pdf, testing |
| **M4 Upload pipeline** | L | Upload init/complete, signed uploads, staged-file quotas, `inspect_file` job, jobs runner + cron sweeper, staging cleanup; customer landing + upload UI with progress/retry | Invalid/corrupt/encrypted/oversized/mislabeled files rejected with messages; works on iOS Safari + Android Chrome; no storage URLs exposed | backend, pdf, security, frontend |
| **M5 Arrange, configure, quote** | M | File list (reorder/rotate/remove), image sets, per-item print config, `POST quotes`, price summary, lazy pdf.js previews; N-up PDFs if Q6 = yes | Quote equals engine expectations; client tampering ignored; keyboard/screen-reader pass on the flow | frontend, backend, pdf, product |
| **M6 Orders, state machine, artifacts, counter payment** | L | `transitionOrder` + event log, idempotent order creation, order token/cookie, status page, `build_artifact` job + validation, counter payment path to `queued` | Double-click → one order; full transition matrix tested; artifact reopened and page-count/size validated; expired-link handling | backend, pdf, security, testing |
| **M7 Shop queue & order detail** | L | Queue with filters/search, order detail, artifact/source download (signed, audited), status controls, mark-paid, cancel, retry, print ticket, chime | End-to-end loop works: customer order → shop prints → collected. **Pilot-A ready (counter payment)** | frontend, backend, product |
| **M8 Online payments** | L | Provider adapter, Razorpay impl + fake test provider, session creation, verify endpoint, webhooks, expiry job, late-payment handling, refund flow, payment-event ledger | Full sandbox matrix (success, fail, abandon, duplicate, mismatch, bad signature, delayed, refund). **Pilot-B ready** | payments, security, testing |
| **M9 Retention, hardening, security review** | M | Retention/PII sweeps, rate limits tuned, CSP/headers, PDF-sanitisation verification, Sentry + job alerts, backup/restore drill, security review pass with severity-rated findings | No critical/high findings open; retention proven on test data; threat-model walkthrough signed off | security, backend |
| **M10 QA & pilot readiness** | M | Playwright mobile E2E suites, axe + manual accessibility audit, worst-case pipeline soak, runbook and shopkeeper quick guide, pilot metrics views, production seed, QR poster, rollback plan | Release gate from the testing skill passes (no critical payment/tenant/file-loss defects) | testing, frontend, product |

**Dependencies:** M0 → M1 → M2 → (M3 ∥ M4) → M5 → M6 → M7 → M8 → M9 → M10. Merchant onboarding runs in parallel from today, so M8 is not blocked by KYC.

**Post-pilot backlog (evidence-driven):** DOCX conversion worker, ready notifications (WhatsApp/web push), Realtime queue, tiered pricing UI, GST invoices, per-page rotation, multi-shop self-serve onboarding, worker extraction.

### How I will work milestone by milestone

1. Restate scope and acceptance criteria for the milestone (using the relevant skill).
2. Implement in thin vertical slices, with tests written alongside critical logic.
3. Run the quality gates (types, lint, tests, accessibility where UI is involved).
4. Update docs and ADRs, then present the result for your review before starting the next milestone.

---

## 8. Mock design alignment

Reference: `docs/design/quickprint-mock.png` (customer: Landing, Upload, Order Summary, Order Placed; shop: Dashboard, Order Details). Brand direction is green primary, rounded cards, and printer illustration.

### 8.1 What the mock settles

| Open question | Resolution from the mock |
|---|---|
| Q1 Settings per item or per order | **One settings set per order**, applied to all files (Paper Size, Print Type, Sides, Copies). The data model keeps `order_items`, so per-item settings can come later without a migration. M5 builds the single-settings UI. |
| Q5 Customer phone | The shop's order detail shows a customer phone, so **phone is collected**. Make it required in the pilot (pickup verification, support). Name stays optional. |
| Order reference | Customers see **`QP-<order_number>`** (e.g. QP-1025). |
| Payment emphasis | The checkout CTA is "Pay ₹38 & Place Order" with UPI, so online payment is the headline path. See §8.3. |

### 8.2 Mock-to-plan mapping

| Mock element | Plan |
|---|---|
| Landing: "Get Started", Upload / Pay / Collect checklist | Shop landing (C1). Copy and shop name from `shops` |
| Upload: dashed drop zone, thumbnails with ✕, "Add More Files" | Upload UI (M4), thumbnails from `preview_key`, delete via C7 |
| Print Preferences: Paper Size, Print Type, Sides, Copies stepper | Shop-driven options from C1 (`priceRules`); Sides hidden if the shop has no double-sided rule |
| Order Summary: Files (3, 18 pages), type, paper, copies, **Print Charges ₹36 + Service Fee ₹2 = ₹38** | Quote result gains a `serviceFeePaise` line (see 8.4) |
| "Secure Payment via UPI" + UPI/GPay/PhonePe/Paytm logos | Razorpay UPI intents (M8). Logos are the provider's, not ours |
| Order Placed: **QP-1025**, "collect from the shop counter", View Order Status | C9 response + status page (C11) |
| Shop dashboard cards: New Orders, Pending Printing, Ready for Pickup | Counts by status group, one `GET /staff/shops/{id}/orders/summary` call (new, S13) |
| "Live" badge, "Welcome, ABC Stationery!" | `accepting_orders` indicator; toggle on Settings |
| Today's Orders table: Order ID, Pages, Copies, Amount, Status, View | Queue (S2). Pages = `selected_pages × copies` summary |
| Sidebar: Dashboard, Orders, Pricing, Settings, Reports, Logout | Dashboard/Orders in M7, Pricing/Settings in M2, **Reports in M10** (pilot metrics) |
| Order Details: status chip, customer phone, settings, "Uploaded Files · View Files", thumbnail pager | S3 + file preview via S8; print ticket (S12) |
| "Mark as Ready", "Download PDF", "Print Order" | S4 transition, S7 download. **Print Order** opens the artifact in a new tab for the browser print dialog and moves the order to `printing` (confirmable) |

**Status labels** in the UI map onto the documented statuses, which stay unchanged:

| Label in mock | Statuses |
|---|---|
| New | `submitted`, `awaiting_payment` (counter, unpaid) |
| Paid | `paid`, `queued` |
| Printing | `printing` |
| Ready | `ready` |
| (not shown) | `collected`, `cancelled`, `refunded`, `failed` shown in the Orders list filter |

### 8.3 Tension to resolve: online payment first or counter first

The mock leads with UPI and "Place Order" after payment. My roadmap puts online payment at M8 so the pilot is not blocked by merchant KYC. Both can be true:
- Build the checkout screen exactly as in the mock from M6, with a payment method selector that shows only enabled methods.
- Until M8, the button reads "Place Order" and the confirmation says "pay at the counter".
- When Razorpay is enabled, the button becomes "Pay ₹X & Place Order" with no layout change.

If you would rather have online payment before any pilot, swap M8 ahead of M7 and mark merchant onboarding as the critical path.

### 8.4 Schema and API deltas from the mock

- `shop_settings.service_fee_paise integer not null default 0`. Shown as a separate quote line and **not** part of print charges.
- `quotes` / `orders`: add `print_charges_paise` and `service_fee_paise`; `total = print_charges + service_fee + adjustment`. The quote response and order snapshot carry both lines. The `min_order_paise` top-up stays an adjustment line.
- Customer-facing reference `QP-<order_number>`. `order_number` stays sequential per shop (`shop_order_counters`). Because it is guessable, it is **never** an authorization factor (access is via order token). Staff verify the customer's phone at handover. I keep `pickup_code` as an optional secondary check the staff can ask for; say if you would rather drop it.
- `customer_phone` required on order create in pilot mode (`shop_settings.require_phone`, default true).
- New S13 `GET /orders/summary` → `{ new, pendingPrinting, readyForPickup }`.
- Print Order action: `POST /orders/{id}/transitions { to: "printing" }` after the artifact opens, no new endpoint.

### 8.5 Gaps in the mock (to design before M5/M7)

| Gap | Why it matters |
|---|---|
| Name/phone entry, payment method choice, terms/privacy line | Needed before the Order Summary; PII notice and consent |
| Document preview before confirming | Required by the skills (explicit preview and confirmation) and for trust |
| Rotate and reorder, image sets, page range, layout (1/2/4-up) | In MVP scope, absent from Upload and Preferences screens |
| Printer-margin disclaimer | Previews can differ from the printed output |
| Error, empty, loading and retry states for upload, quote, payment | Required by CLAUDE.md |
| Shop closed / not accepting orders state on the landing page | `accepting_orders` and hours |
| Order Status page (timeline, expiry, cancel) | "View Order Status" has no mock |
| Payment failed / abandoned / expired screens | Retry path |
| Shop: login, Pricing and Settings screens, filters/search, mark-paid for counter orders, cancel, refund, retry-processing, failed-order state | Core staff actions not shown |
| Shop dashboard on tablet/phone widths | The mock is desktop-only |
| Reports | Defined in M10 from the pilot metrics |
| Accessibility | Check contrast of white text on green and of light-green chips; status must not rely on colour alone |

The mock shows two states per screen at most, so I will design the missing states in the same visual language when I reach each milestone, and show them for review before building.

### 8.6 Design tokens to extract (M0)

Primary green (buttons, sidebar, success), light-green surface (cards and chips), blue (printing), purple (ready), orange (new), 12–16 px radii, soft card shadows, Inter-style sans-serif. I will define these as Tailwind/shadcn theme tokens in M0 and check them against WCAG AA.
