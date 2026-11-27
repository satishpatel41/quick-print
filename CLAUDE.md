# QuickPrint Project Instructions

## Product
QuickPrint is a mobile-first web/PWA ordering platform for local stationery and print shops. Customers upload PDFs/images, choose print options, get transparent pricing, pay (or select shop-configured counter payment), and collect. Shops receive organized orders and print-ready files in a queue.

## Stack baseline
- Next.js (App Router), React, TypeScript
- Tailwind CSS and shadcn/ui
- Supabase: PostgreSQL, Auth (where needed), private Storage
- Server-side PDF processing using pdf-lib; image processing with Sharp where appropriate
- Payment provider adapter (initial India-focused provider such as Razorpay, subject to merchant onboarding and provider requirements)
- Deploy web app; PWA first. Avoid separate native apps and printer-driver integration in MVP.

## Product principles
1. Mobile-first, fast, accessible, and usable without app installation.
2. Keep the first pilot focused on one shop; support multi-shop tenancy in the data model.
3. Shop-configurable pricing and print capabilities; never hardcode a shop's rates.
4. Do not trust client-side page counts, prices, payment status, or file metadata. Validate server-side.
5. Uploaded files are private, scoped to a shop/order, and short-lived according to retention policy.
6. Prefer explicit order states and auditable transitions. Avoid ambiguous status strings.
7. Keep PDF generation deterministic and preview the result before print submission.
8. Don't introduce microservices, Kubernetes, native apps, or direct printer integrations in the MVP without a clear need.

## Engineering standards
- Strict TypeScript; avoid `any` unless justified and isolated.
- Validate all external input with schemas.
- Server-side authorization on every order/file operation.
- Idempotency for payment/order actions and webhooks.
- Handle errors with actionable user messages, never expose secrets or internal stack traces.
- Write tests for pricing, order state transitions, PDF transformations, payment verification, and tenant isolation.
- Include loading, empty, error, success, and retry states in UI.
- Document assumptions and decisions in concise ADRs when architectural choices are material.

## MVP order flow
Upload -> server validation -> file/page inspection -> print options -> price quote -> payment/order creation -> payment verification -> print-ready artifact -> shop queue -> printing -> ready -> collected.

## Definition of done
- Function works on common mobile browsers and desktop.
- Server validates input and authorization.
- No sensitive files or payment secrets are exposed.
- Error and retry states are implemented.
- Automated tests cover critical logic.
- Accessibility and basic observability are considered.
- Relevant documentation is updated.
