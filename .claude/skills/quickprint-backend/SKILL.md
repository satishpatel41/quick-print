---
name: quickprint-backend
description: Use when implementing QuickPrint APIs, database operations, order lifecycle, upload validation, authorization, pricing logic, or server-side business rules.
---
# QuickPrint Backend Skill

Build secure, testable domain services and API handlers.

## Rules
- Validate every request at the server boundary.
- Verify file type using content/signatures where possible, not filename alone.
- Enforce size, count, and page limits from shop configuration and global safeguards.
- Keep storage private and issue scoped, expiring access URLs.
- Authorize each order/file access using shop membership or the chosen guest-order access mechanism.
- Do not trust client page counts, pricing, file metadata, or payment status.
- Use transactions for operations that must be atomic.
- Use idempotency keys for order creation and payment initiation where applicable.
- Maintain audit events for sensitive shop actions.

## Order lifecycle
Define legal transitions in one service and reject invalid transitions. Include cancellation, payment failure, expiry, and refund pathways as appropriate. State transitions should be timestamped and auditable.

## Pricing
Compute quotes server-side from validated document/page information, shop pricing configuration, options, copies, page ranges, and layout. Save quote snapshots on orders. Make rounding rules explicit and test them.

## File workflow
- Upload into private staging storage.
- Validate and inspect files.
- Associate validated files with an order.
- Generate derivative/print-ready output.
- Restrict access and clean up abandoned staging files.
- Retain/delete based on policy.

## Reliability
- Handle processing failures with retry-safe jobs or operations.
- Record error categories without storing document contents in logs.
- Avoid duplicate orders from repeated requests.
- Use rate limits and abuse controls where appropriate.
