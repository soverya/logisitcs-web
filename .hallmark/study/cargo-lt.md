# Study · cargo.lt · fetched 2026-12-19

source: https://www.cargo.lt/ (homepage, rendered at 1440 x 900 in Chrome; same-origin CSS: cargo.css, cargo_sales.css, cargo_slider.css, cargo_informs.css)
reference shot: `cargo-lt-desktop.jpg`
attestation: values below come from computed styles and the fetched CSS, not from memory.

## What it is

A freight and transport exchange. It works as a **dashboard you work in**, not a marketing page: there's no hero, no headline and no pitch. The first screen is the tool itself.

## Anatomy (desktop, 1440)

```
┌──┬──────────────────────────────────────────────────────────────┐
│C │ [+ add load] [+ add transport]            [Login] [Sign up] 🏳 │  top bar, ~50px, no fill
├──┼──────────────────────────────────────────────────────────────┤
│▣ │ ┌ Road | Sea | Air ───────────┐  ┌ Company search | Unpaid | Debt ┐
│▣ │ │ Loads (out/in) │filter│ Transport (out/in) │  │ [search input][🔍]           │
│▣ │ │ ☐ 8  ☐ 24 │🏳 Armenia ▾│☐ 63 ☐ 81 │  └──────────────────────────────┘
│▣ │ │ … ~45 country rows …        │  ┌ Chat | Forum | News | Legal | … ┐
│▣ │ │ ▾ another country           │  │ latest: today 3d 7d [search]    │
│▣ │ │ [Find loads]   [Find transport]│ │ 08:34 Name…, Co…                │
│  │ └─────────────────────────────┘  │ message preview…                │
│  │                                   └──────────────────────────────┘
│  │ footer: help · rules · ads · contract / company reg. line / ©     │
└──┴──────────────────────────────────────────────────────────────┘
```

- **Icon rail**, left, 49px wide: one vertical column of category icons (vehicle types, cargo types, CV, "new" badges). Icons only, no labels.
- **Top bar**: two quick-create actions on the left (each an icon plus a label), auth buttons and a language flag on the right.
- **Two columns of panels.** Left 528px: the main search, set up as a matrix of countries × (loads out/in, transport out/in), each count a checkbox and a link. Right ~800px: company search on top, then a live community feed (chat, forum, news, legal…).
- **Every panel is a tab strip over its content.** Tab labels are uppercase, and the active tab has an orange label and a 2px orange underline. Inactive tabs have a 2px #dadada underline.
- **The table is the product.** It has 21px rows, 1px #dadada cell borders, numbers in blue links, flags inline, and a `▾` per row that opens regions. The "transport" columns sit on a faint blue tint (#ebf4f9); the "loads" columns sit on a faint cream (#fffff5).
- **Feed rows**: time, a bold name, a truncated company link, then one line of preview. There are no avatars and no cards.
- **The footer** is one quiet line of links plus the legal entity line.

## Extracted tokens

| role | value | notes |
|---|---|---|
| accent | `#f97a26` | 33 uses: active tab label and underline, logo. The only saturated colour in the chrome |
| accent alt | `#ff790b` | hover/variant |
| link | `#1f5ab8` | counts, filters, "another country" |
| ink | `#000000` | body text |
| muted ink | `#757575` / `#858585` | secondary text |
| rule | `#dadada` | 88 uses: every border, inactive tab underline, panel border |
| rule soft | `#ececec` / `#eaeaea` | row separators |
| surface | `#ffffff` | panels; the page bg is white too |
| tint, transport | `#ebf4f9` | column wash |
| tint, loads | `#fffff5`, `#fff7ed` | column wash / orange-tinted note |
| success | `#73a532`, `#17a64d`, `#e7f4da` | status |
| danger | `#d70000` | |
| button (legacy) | bg `#d3d3d3`, 1px `#808080`, radius 3px | grey bevel-style buttons |
| panel | 1px `#dadada` + `box-shadow: 0 0 2px #dadada`, radius 0 | flat, square |
| radius | 0 on panels, 3–5px on controls | |
| font | Arial, Helvetica, sans-serif | one family everywhere |
| sizes | 12px body (dominant), 14 / 16 / 18, display 24 / 30 / 40 | very dense |
| tab height | 42px | |
| row height | 21px | |

## What to carry over to logistics-web

The structure is what makes the site work. The 2009-era surface is the part to leave behind.

**Keep:**
1. Tool-first: the search matrix is the home page. Don't add a marketing hero in front of it.
2. The icon rail plus the top bar with "add load" and "add transport" as the two primary actions.
3. Two columns of panels: search on the left, network and feed on the right.
4. Tabbed panels with one accent underline as the only colour signal in the chrome.
5. A dense country × direction table with counts as links and per-column tints that separate loads from transport.
6. A single orange accent on a neutral grey and white system, plus one blue for links.

**Update:**
1. Body text from 12px to 14–16px, with tabular figures (`font-variant-numeric: tabular-nums`) for the counts.
2. Tab labels in sentence case, not uppercase (Hallmark Floor 9). Mark the active state with the orange underline and weight.
3. Replace the grey bevel buttons with one primary button style (orange fill) and one quiet secondary style.
4. Row height from 21px to 32–36px. That is still dense, but it gives touch room and visible `:focus-visible` rings.
5. Give the icon rail labels, either as a tooltip or as an expanded state. Icons alone are guesswork.
6. Swap Arial for one modern grotesk that has tabular figures (Inter, Geist, General Sans…).
7. Make the layout responsive: on narrow screens the columns stack and the rail becomes a bottom bar.

**Don't copy:** the "C" logo, the cargo.lt name, the flag/icon artwork or any copy. Use your own brand, and if you want the orange, choose your own hex near it rather than the exact `#f97a26`.

## Hallmark routing for the build

This is an **app screen** (`flow.md` § App screens), genre **modern-minimal**, job: *find loads / post a load*.

## Built reference

The static screen built from this study lives in `reference/` (`reference/index.html`, `app.css`, `app.js`, plus the Coral `tokens.css` and `base.css` it imports). It is a style reference only; the app lives in `src/`.
