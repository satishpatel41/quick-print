---
name: quickprint-testing
description: Use when writing or planning tests, debugging, quality assurance, acceptance testing, regression testing, or release readiness for QuickPrint.
---
# QuickPrint Testing Skill

Test QuickPrint from domain logic to user workflows. Prefer deterministic tests and fixtures that contain no real personal documents.

## Test layers
- Unit: pricing, page-range logic, layout calculations, state transitions, validation.
- Integration: database authorization, storage access, order creation, PDF pipeline, payment webhooks.
- E2E: upload to checkout/order submission; shop queue to ready/collected.
- Security: cross-shop isolation, unauthorized access, malformed files, webhook replay, token expiry.

## Critical cases
- Image and PDF uploads, multiple files, reorder, rotate, preview.
- Invalid type, corrupt files, size/page limits, upload interrupted.
- Single/multi-copy, page selection, B&W/color and supported duplex modes.
- Price quote consistency with saved order.
- Double submission and idempotency.
- Payment success, failure, timeout, duplicate webhook and amount mismatch.
- Shop status transition restrictions.
- Expired guest links and deleted files.
- Mobile viewport, keyboard navigation and accessible labels.

## QA output
For each defect report include: title, severity, environment, steps, expected result, actual result, logs/screenshots with sensitive data redacted, and regression test recommendation.

## Release gate
No release for critical/high security issues, payment integrity defects, cross-tenant exposure, or unrecoverable order/file loss. Confirm smoke tests, monitoring, retention/deletion, and rollback plan.
