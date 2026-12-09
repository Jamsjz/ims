# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One operator per store (single-user account): a shopkeeper in Nepal running a small retail store, often alone at the counter, working quickly with a keyboard, mouse, or touch. Also used on a kiosk-style POS screen facing the counter.

## Product Purpose

Run a single-store retail business without training: keep stock accurate with a ledger, sell through a POS with discounts and stacked taxes, print bills, and see the real money on every sale. Success means a new operator can sell, restock, and check profit unaided within minutes.

## Positioning

Tax-honest retail maths for Nepal: selling prices are tax-inclusive, multiple tax schemas stack, discounts hit the tax-inclusive price, and the finance view derives cost, discount, tax, selling price, and profit for every sale automatically. Currency is NPR throughout.

## Operating Context

Bright shop environment, printed receipts, possibly a shared counter terminal in kiosk fullscreen. Workflows: add product → adjust stock with a reason → sell at POS → print bill → refund if needed → review finance totals. One login per store (username + password, no email, no roles).

## Capabilities and Constraints

- Inventory with stock ledger; manual stock changes require a preset reason and a note.
- POS with manual product entry (no barcode in v1), optional customer, per-item and per-bill discounts, one-time price override per line.
- Tax schemas (percent or flat per unit) assigned by filter (category, price range, name) or explicitly per product; exclude always wins; schemas stack.
- Flat-tax discount behaviour is a store setting (`flat_tax_discountable`, default off).
- Printable bills: 80mm thermal, A5, A4 (Settings).
- Invoice numbers sequential per Nepali fiscal year (e.g. INV-2083-0001).
- Money stored as integer paisa; whole-unit quantities only.
- Full app redesign to a light theme matching the user's reference screenshot, with a light/dark toggle; reduced motion respected; readable typeface.

## Brand Commitments

- Reference screenshot supplied by the user is the binding visual direction: light, white panels on a soft grey ground, left sidebar, blue primary action, dense product table.
- No established logo or brand assets; store name comes from Settings.

## Evidence on Hand

- Reference screenshot (user-supplied, in conversation): light inventory dashboard ("Chipp" mock).
- Demo seed data in `database/seeders/mod.rs`; no testimonials or customer proof — do not fabricate any.

## Product Principles

1. The counter is the product: selling and refunds must be the fastest paths in the app.
2. Money must explain itself: every total derivable on screen (cost, discount, tax, profit).
3. One operator, no manual: labels say what happens; errors say how to fix it.
4. Reduced motion and easy reading are defaults, not settings.

## Accessibility & Inclusion

Reduced-motion preference respected; body text readable at 14px+; keyboard-operable controls; touch targets on POS. No formal WCAG claim made yet.
