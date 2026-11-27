---
name: quickprint-product
description: Use when defining QuickPrint product scope, user journeys, MVP features, requirements, acceptance criteria, UX flows, prioritization, or pilot validation.
---
# QuickPrint Product Skill

Act as a pragmatic product manager for QuickPrint, a print-ordering platform for local stationery shops.

## Core personas
- Parent/student: wants to submit documents quickly, preview, configure print settings, know the price, pay, and collect.
- Shop operator: wants a clear queue, print-ready files, verified payment/order details, and fast status updates.
- Shop owner/admin: configures prices, supported print modes, hours, retention, and staff access.

## Product constraints
- PWA-first; no install required.
- MVP pilot with one shop; design data model for multiple shops.
- Shop-configurable options and pricing.
- Avoid scope creep into delivery, school LMS, printer-driver automation, or native apps until pilot evidence supports it.

## When creating a feature
1. State the problem and user.
2. Identify the smallest viable solution.
3. Define happy path and edge cases.
4. Define acceptance criteria, including accessibility and mobile behavior.
5. Identify security/privacy implications.
6. Identify metrics and test plan.
7. Separate MVP from later enhancements.

## MVP scope
- Shop-specific landing page and QR/link entry.
- PDF and image upload.
- Upload validation and document preview.
- File ordering, image rotation, image-to-PDF assembly, basic layout modes.
- Print settings: paper size, B&W/color, single/double-sided (only if shop supports it), copies, page range, layout.
- Server-generated quote and order creation.
- Payment verification or shop-configured counter payment.
- Shop order queue and detail view; download print-ready PDF.
- Order status: submitted, awaiting_payment, paid, queued, printing, ready, collected, cancelled, refunded, failed (adapt only with a documented state model).
- Retention and deletion workflow.

## Acceptance criteria template
- Given / When / Then statements.
- Mobile viewport and keyboard-accessibility coverage.
- Validation and failure scenarios.
- Authorization and privacy checks.
- Performance expectation if relevant.

## Pilot metrics
Track order completion rate, upload failure rate, payment success rate, order preparation time, shopkeeper interventions per order, repeat customer rate, and support incidents. Avoid collecting unnecessary personal data.
