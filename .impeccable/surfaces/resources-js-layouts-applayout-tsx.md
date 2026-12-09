---
version: 1
slug: "resources-js-layouts-applayout-tsx"
primary_target: "resources/js/layouts/AppLayout.tsx"
related_targets: ["resources/js/pages/Inventory/Index.tsx","resources/js/pages/Pos/Index.tsx"]
---

# Surface brief: app shell + inventory-led redesign

Mode: Operate. Audience: single store operator at a counter. Job: sell fast, keep stock true, understand money.

## Direction contract

THESIS: A calm back-office ledger in daylight — white panels, hairline borders, one blue accent — that refuses the current zinc-dark dashboard and generic card-soup. The table is the product; chrome stays quiet.

OWN-WORLD: Off-white ground (#f4f5f7 light / #101317 dark), pure white (dark: #171b21) panels with 1px slate borders and soft 12-16px radii, Geist text with Geist Mono only for numbers/IDs, muted blue accent (#2f7fc4 light, desaturated in dark), amber for low stock, rose for destructive. Icon system: small inline stroke SVGs, one weight.

STORY: Operator lands on Dashboard, sees today's money and what is running out, moves to Inventory to restock or fix a price, sells at POS, prints the bill, checks Finance to see profit per sale. Every screen names its primary action in the top bar.

FIRST VIEWPORT: Left sidebar (store wordmark, user chip, search, sectioned nav, trial-style footer card replaced by low-stock summary, settings/support links). Main column: page title left, theme toggle + Export-style secondary + primary blue action right. Below title: stats strip panel ("Total Products 321" pattern), then table panel with dense rows, sticky bulk-action bar when rows are selected, and pagination footer. Primary action sits top-right and never moves.

FORM: Replacement world pinned by user reference; no roll. seed: none (pinned) — "redesign to make the looks similar to this. Improve the UX, and the UI."

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
