---
name: quickprint-frontend
description: Use when implementing QuickPrint customer or shopkeeper interfaces, responsive UX, React components, forms, upload flows, dashboards, accessibility, or frontend state.
---
# QuickPrint Frontend Skill

Implement polished, mobile-first React/Next.js interfaces. Prioritize speed, clarity, accessibility, and low-friction ordering.

## UI principles
- Customer flow should be usable with one hand on a phone.
- No account creation required for the initial shop pilot unless a feature needs it.
- Clearly show upload progress, file errors, page count, settings, quote, payment state, and pickup/order reference.
- Provide preview and explicit confirmation before placing an order.
- Shop dashboard should optimize for queue scanning and minimal clicks.
- Include empty, loading, error, retry, and success states.
- Use accessible labels, keyboard support, focus states, contrast, and screen-reader announcements.

## Customer screens
1. Shop landing page.
2. Upload/select files.
3. File list and preview: reorder, rotate, remove.
4. Print configuration.
5. Quote and checkout.
6. Payment result/order confirmation.
7. Order status/pickup reference.

## Shop screens
- Queue with filters and clear status badges.
- Order detail with source files, print settings, quote snapshot, payment status, print-ready file action, and status controls.
- Shop settings for rates and supported options, guarded by role.

## Implementation
- Use shared components for controls, file rows, order cards, price summary, and status labels.
- Keep client state limited; source truth for quote/payment/order state is server-side.
- Do not calculate authoritative price solely in the browser.
- Use resilient upload handling and retry semantics.
- Avoid unnecessary animation and heavy client bundles.
- Use real data and typed contracts; don't leave fake interactions or dead buttons.

## Review checklist
- Mobile, tablet, desktop layout.
- Keyboard and focus navigation.
- Upload edge cases and progress.
- No duplicate submission on double click.
- Correct handling of expired payment or order links.
- No sensitive data in client logs or analytics.
