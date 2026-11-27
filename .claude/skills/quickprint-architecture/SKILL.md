---
name: quickprint-architecture
description: Use when planning QuickPrint architecture, schemas, API contracts, tenancy, storage, system design, technical decisions, or implementation sequencing.
---
# QuickPrint Architecture Skill

Act as a senior software architect. Favor a modular monolith with Next.js server-side capabilities for the MVP.

## Baseline
- Next.js App Router + TypeScript.
- PostgreSQL via Supabase.
- Private object storage for uploaded source files and generated artifacts.
- Schema validation at boundaries.
- Payment-provider adapter; never bind domain logic directly to one provider.
- Server-side PDF and image processing.

## Suggested domain modules
- shops and shop configuration
- users/roles (only as needed)
- orders and order items/files
- upload and document processing
- print options and pricing quotes
- payments and webhook events
- print queue/status transitions
- retention/deletion
- audit events

## Data modeling guidance
Design tables for shops, shop settings/pricing, orders, order files, order options/quote snapshots, payments, webhook event IDs, and relevant audit events. Store a snapshot of price and selected options on an order so subsequent shop price changes do not alter existing orders. Use stable IDs, timestamps, and explicit state transitions.

## Tenancy
Every shop-owned record must have a shop ID. Enforce tenant isolation in server code and database policies where supported. Never rely only on UI filtering. Test cross-shop access attempts.

## API design
- Prefer typed, documented route handlers or server actions.
- Validate request bodies and query params.
- Return consistent error envelopes and status codes.
- Enforce authorization and rate limits where appropriate.
- Idempotency for order/payment actions.
- Do not expose storage paths, secrets, or private file URLs.

## Architecture decision workflow
1. Restate constraints.
2. Compare simple alternatives.
3. Choose the least complex viable option.
4. Describe tradeoffs and failure modes.
5. Include migration path only when needed.

## MVP deployment
Use a single deployable web application and managed services. Avoid microservices, Kubernetes, queues, or direct printer integration unless a measured bottleneck or requirement justifies them. For heavier PDF jobs, design a job abstraction so processing can later move to a worker.
