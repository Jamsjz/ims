---
name: IMS Store
description: A calm back-office ledger for a single-store Nepalese retailer — sell, restock, print, and see the money.
colors:
  accent: "#8c1230"
  accent-deep: "#a3163a"
  accent-soft: "#f7e3e8"
  accent-dark: "#e5486a"
  bg: "#f3efec"
  shell: "#fbf8f6"
  panel: "#ffffff"
  panel-2: "#fdfbf9"
  line: "#eadfd9"
  line-strong: "#d9c8c0"
  ink: "#1d1517"
  muted: "#6f5f63"
  faint: "#77616b"
  bg-dark: "#120d0f"
  panel-dark: "#20181b"
  ink-dark: "#f3e9eb"
  muted-dark: "#b8a3aa"
  faint-dark: "#9b858d"
  line-dark: "#34262b"
  warn: "#b45309"
  warn-bg: "#fdf3e3"
  danger: "#cf222e"
  danger-bg: "#fdecec"
  ok: "#1a7f4b"
  ok-bg: "#e7f6ee"
typography:
  headline:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.08em"
  mono:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
  chart-label:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, monospace"
    fontSize: "10px"
    fontWeight: 400
    lineHeight: 1.2
  small:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  wordmark:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  stat:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, monospace"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1
  display-num:
    fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, monospace"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.accent-deep}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-ghost:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  input:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  chip:
    backgroundColor: "{colors.panel-2}"
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
---

# Design System: IMS Store

## Overview

**Creative North Star: "The Daylight Ledger"**

A calm back-office ledger kept in daylight: white panels and hairline rules on a soft grey ground, one blue accent doing the talking, and dense tables that trust the operator to scan rather than admire. The system was rebuilt from a dark zinc dashboard into this light world (with a token-flipped dark mode) to match a bright shop counter where screens compete with sunlight and paper receipts.

The personality is precise, quiet, and literate. Chrome recedes — sidebar, topbar, and panels stay neutral — so money, stock counts, and the primary action are the loudest things on any screen. Numbers are set in mono and aligned; words are set in Geist and left alone.

**Key Characteristics:**
- Light-first, token-flipped dark mode (`.dark` on `html`, persisted in `localStorage`)
- One accent blue; amber only for low stock, rose only for destructive/refunded
- Hairline 1px borders instead of shadows for separation; soft wide shadow only on the shell and floating bulk bar
- Geist for UI text, Geist Mono exclusively for numbers, IDs, and invoice numbers
- Reduced motion by default: one authored pop (bulk bar), everything else static

## Colors

A restrained palette: slate neutrals tinted from the ground, plus a single desaturated blue accent. Semantic colors appear only as small pills and status text, never as surfaces.

### Primary

- **Ledger Blue** (`{colors.accent}`): primary actions, active nav, links, focus rings, selected rows. Hover deepens to `{colors.accent-deep}`. Dark mode uses `{colors.accent-dark}`.
- **Ledger Blue Soft** (`{colors.accent-soft}`): active nav pill background, avatar initials, placeholder tiles — the accent at whisper volume.

### Neutral

- **Shop Floor** (`{colors.bg}`): the page ground outside the app shell.
- **Shell** (`{colors.shell}`): the app container surface inside the rounded frame.
- **Panel White** (`{colors.panel}`): cards, table surfaces, inputs, menus.
- **Hairline** (`{colors.line}`) and **Hairline Strong** (`{colors.line-strong}`): borders, dividers, control edges.
- **Ink / Muted / Faint** (`{colors.ink}` / `{colors.muted}` / `{colors.faint}`): primary, secondary, and tertiary text. Faint is tuned to pass 4.5:1 on white and shell; it is for labels and placeholders, never body copy.
- Dark counterparts: `{colors.bg-dark}`, `{colors.panel-dark}`, `{colors.ink-dark}`, `{colors.muted-dark}`, `{colors.faint-dark}`, `{colors.line-dark}` carry the same roles after sunset.

### Semantic

- **Warn** (`{colors.warn}` on `{colors.warn-bg}`): low-stock pills and counts.
- **Danger** (`{colors.danger}` on `{colors.danger-bg}`): destructive actions, out-of-stock, refunded state.
- **OK** (`{colors.ok}` on `{colors.ok-bg}`): positive deltas, completed status, profit figures.

### Named Rules

**The One Voice Rule.** Ledger Blue carries every action and exactly nothing decorative. If a screen needs a second loud color, the layout is wrong, not the palette.

**The ≥4.5 Rule.** Body, placeholder, and link text pass 4.5:1 in both themes. Faint was darkened from the first pass (#8b95a5 → #667085 light) to keep this true.

## Typography

**Display Font:** Geist (with system sans fallback)
**Body Font:** Geist (with system sans fallback)
**Label/Mono Font:** Geist Mono (with ui-monospace fallback)

**Character:** A workhorse grotesque with tight headline tracking; mono is reserved for anything measured — prices, stock, invoice numbers, IDs — so columns align and money scans vertically.

### Hierarchy

- **Headline** (600, 22px, tracking −0.01em): page titles only (`Inventory`, `POS`, `Finance`).
- **Title** (600, 17–18px): panel headings, sidebar wordmark, stat strip titles.
- **Body** (400, 14px/1.5): table cells, form values, nav labels. POS inputs step up to 16px for touch.
- **Label** (600, 11px, uppercase, +0.08em): table headers, sidebar section names.
- **Mono** (400–600, 13–14px): all numeric columns, totals, invoice numbers.

### Named Rules

**The Mono Means Measured Rule.** Geist Mono appears only where a number or code must align. If text can be read, it is set in Geist.

## Layout

The app is full-bleed with no outer frame: a warm-tinted collapsible sidebar (256px expanded, 76px icon rail) with grouped sections (Main menu / Tools / Support) and a fluid main column capped at 1440px, each scrolling independently on desktop (`100dvh` panes); on mobile the page scrolls as one column under a chip nav. Form pages use a two-column layout — section cards down the main column and a sticky Organization rail — with a floating bottom save bar. Page headers are one line: title left, theme toggle + secondary + primary action right — the primary action never moves between screens.

Content rhythm: stats strip panel, toolbar row (segmented stock filter, filters toggle, search), then the table panel. Below the `md` breakpoint the sidebar collapses to a horizontal chip nav; below `sm` the inventory table hides Product ID and Image columns and scrolls horizontally with a right-edge fade cue. POS pairs a tile grid with a sticky 380px cart column on desktop and stacks on mobile.

## Elevation & Depth

Flat by default: hairline borders and tonal steps (ground → shell → panel) carry the depth. Shadows are reserved for two jobs — the shell's ambient lift and the floating bulk-action bar — both soft, wide, and low-opacity.

### Shadow Vocabulary

- **Shell lift** (`0 20px 50px -20px rgba(16,24,40,0.25)`): reserved for floating layers; the app itself is frameless.
- **Control nap** (`0 1px 2px rgba(16,24,40,0.04)`): inputs, ghost buttons, chips — a barely-there resting shadow.
- **Floating bar** (`0 12px 32px -12px rgba(16,24,40,0.35)`): the selection bulk-action pill.

### Named Rules

**The Flat-By-Default Rule.** Panels never gain shadows to feel important. Elevation answers "what floats?" (almost nothing), never "what matters?"

## Shapes

Softly rounded throughout: 8px controls, 12–16px panels, 24px shell. Chips are small 6px pills. Borders are full 1px hairlines on every side — no one-sided accent bars. The logo mark is a simple blue wave disc; placeholder product thumbs use a tinted initial letter instead of stock imagery.

## Components

### Buttons

- **Shape:** 8px radius, 14px medium Geist, 8×16px padding.
- **Primary:** Ledger Blue fill, white text; hover deepens; press scales to 0.98. Disabled switches to hairline grey with muted text (never a faded accent).
- **Ghost:** white fill, hairline-strong border, ink text; hover is row-hover tint.
- **Icon button:** 36px square ghost variant holding one stroke icon (theme toggle).

### Chips

- **Style:** panel-2 fill, hairline border, muted 12px text (category tags).
- **State:** selected filter segment uses accent-soft fill with accent text; warn/danger/ok pills use their tinted bg + semantic text pairs.

### Cards / Containers

- **Corner Style:** 16px radius panels.
- **Background:** panel white on shell ground; hairline border always.
- **Shadow Strategy:** flat-by-default (see Elevation).
- **Internal Padding:** 20–24px panels, 10–12px table cells.

### Inputs / Fields

- **Style:** white fill, hairline-strong border, 8px radius, 14px text (16px on POS); labels above, hints below, errors in danger red.
- **Focus:** accent border + 2px accent-soft ring; caret themed to accent. Global focus-visible outline is suppressed on fields so the ring is the single signal.
- **Error / Disabled:** inline message under the field; disabled controls keep readable contrast.

### Navigation

Sidebar sections are tiny uppercase labels; items are 14px muted text with a 16px stroke icon, accent-soft fill + accent text when active, and a warn pill counting low stock on Inventory. The POS screen drops the sidebar entirely (kiosk column) and gates exit behind the store PIN. Mobile nav is a horizontal chip row.

### Inventory Table

The signature surface: checkbox column, mono Product ID, initial-letter thumb, linked product name, category chip, right-aligned mono Item sold / Price / Stock. Low stock turns amber, zero turns red. Selecting rows floats a pill bulk bar (count, clear, edit, archive) above the pagination footer.

### POS Tiles

White tiles with hairline borders and accent hover; absent photos use a short tinted initial block. Out-of-stock tiles are disabled, faded, and carry an explicit "Out of stock" pill. The cart column is a sticky panel with per-line discount controls and a mono totals block.

## Do's and Don'ts

### Do:
- **Do** keep Ledger Blue for actions, active states, and links only — one voice per screen.
- **Do** set every number, price, and invoice code in Geist Mono, right-aligned in tables.
- **Do** keep ≥4.5:1 contrast for body, placeholder, and link text in both themes; check Faint and Accent first.
- **Do** respect `prefers-reduced-motion`: the only entrance is the bulk-bar pop; rows and tiles appear statically.
- **Do** put the primary action top-right on every screen and keep its position stable.

### Don't:
- **Don't** add purple/blue gradients, neon glows, gradient text, or oversaturated accents.
- **Don't** use Inter, serif faces, or emoji/unicode glyphs as icons; icons are inline stroke SVGs at one weight.
- **Don't** nest cards, box metrics in equal hero-card grids, or use a one-sided border bar as decoration.
- **Don't** use mono for prose or technical cosplay; mono means measured.
- **Don't** ship pure black (`#000`); the darkest surface is the dark-mode ground/panel pair.
- **Don't** hide disabled states behind opacity of a colored fill — disabled must read as disabled at a glance.
