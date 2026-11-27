# QuickPrint

Mobile-first PWA for ordering prints from local stationery shops: upload, configure, get a server-side quote, pay, collect.

**Status:** UI prototype of the [mock design](docs/design/quickprint-mock.png) with sample data. There is no backend yet (see the [roadmap](docs/architecture.md)).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000  (redirects to the demo shop)
npm test         # pricing, order state machine, option resolution, phone validation
npm run typecheck && npm run lint && npm run build
```

## What works in the prototype

| Area | Route | Notes |
|---|---|---|
| Customer landing | `/s/abc-stationery` | Shows a closed state when the shop pauses orders |
| Upload | `/s/abc-stationery/upload` | Real file picker + drag-drop; PDF/JPG/PNG sniffed by content, size/count limits, friendly rejections; print options; live price |
| Order summary | `/s/abc-stationery/summary` | Itemised quote, phone validation, double-click-safe pay button (payment is **simulated**) |
| Order placed / status | `/s/abc-stationery/order/QP-1026[/status]` | Confirmation and live status timeline |
| Shop dashboard | `/shop` | Stat cards, today's orders, Live/Paused switch |
| Orders | `/shop/orders`, `/shop/orders/QP-1025` | Filters, search, detail, status actions following the legal state machine, cancel with confirmation |
| Pricing / Settings / Reports | `/shop/pricing`, `/shop/settings`, `/shop/reports` | Read-only rate card; accepting-orders switch and data reset; Reports is a placeholder (M10) |

Orders are kept in this browser's `localStorage`, so an order placed in one tab appears in the shop tab.

## Not built yet (by design)

Real storage/inspection, print-ready PDF generation (Download PDF is disabled), Supabase, staff auth (Logout just leaves the shop view), Razorpay, retention jobs. All of that is covered by the milestones in [docs/architecture.md](docs/architecture.md). The pricing and state-machine modules in `src/lib` are pure and are meant to be reused by the server.

## Project rules

[CLAUDE.md](CLAUDE.md) and the skills in [.claude/skills](.claude/skills).
