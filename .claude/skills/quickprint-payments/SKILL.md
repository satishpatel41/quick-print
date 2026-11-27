---
name: quickprint-payments
description: Use when integrating payment gateways, UPI checkout, payment status, webhooks, refunds, receipts, or payment-related order handling for QuickPrint.
---
# QuickPrint Payments Skill

Implement provider-agnostic payment handling, using an India-capable provider selected after checking current provider terms, fees, onboarding and supported methods.

## Core principles
- The server creates payment sessions/orders.
- The client never sets authoritative paid status.
- Verify payment signatures and webhook authenticity according to provider documentation.
- Webhooks are idempotent and safely replayable.
- Persist provider IDs, status, amount, currency, and timestamps; do not store card credentials.
- Match verified payment amount/currency to the QuickPrint order.
- Keep payment status distinct from print/order status.
- Protect webhook endpoint and record processed event IDs.

## Flow
1. Create a server-side quote and order/payment record.
2. Create provider checkout using the server-validated amount.
3. Customer completes or abandons checkout.
4. Verify provider response and/or webhook using official documented methods.
5. Update payment status only after verification.
6. Transition order into the appropriate paid/queue state.
7. Handle duplicate events, late payments, expiry, cancellation and refunds.

## Testing
Use provider sandbox/test mode. Test success, failure, abandonment, duplicate webhooks, amount mismatch, signature failure, delayed confirmation, refund, and retry. Do not expose secrets in logs or frontend bundles.
