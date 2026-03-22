# CivicLedger Design Spec
**Date:** 2026-03-21
**Version:** 1.0
**Repo:** civic-clarity

---

## 1. Product Summary

CivicLedger is a client-side city budget transparency platform. It applies consumer personal-finance app design principles to government budget data, making city spending explorable in under 60 seconds without prior knowledge of public finance. Launch city is Chicago, IL with FY2024 and FY2023 data pre-loaded. Any city can be loaded via JSON import.

---

## 2. Tech Stack

| Layer | Choice |
|-------|--------|
| Build | Vite 5 + React 18 |
| Styling | Tailwind CSS v3 + inline styles for design-token colors |
| Visualization | Custom SVG (no Recharts — dropped from dependencies) |
| Fonts | Google Fonts CDN: DM Serif Display, Space Mono, Mulish |
| State | useState + useMemo in App.jsx (no global store) |
| URL sync | window.history.replaceState with hash encoding |
| Deployment | Static hosting (deferred — decided post-initial build) |

---

## 3. Repository Structure

```
civic-clarity/
  src/
    main.jsx
    App.jsx
    components/
      NavBar.jsx
      HeroStats.jsx
      BudgetFlow.jsx        # Custom SVG visualization (replaces SankeyPanel)
      CardGrid.jsx
      BreadcrumbBar.jsx
      ImportModal.jsx
    data/
      chicago.js            # Chicago FY2024 + FY2023 pre-loaded
    hooks/
      useDrillPath.js       # drillPath state + URL sync
      useChartWidth.js      # ResizeObserver → pixel width
    utils/
      format.js             # fmt(), pctOf(), yoyPct()
  public/
  index.html                # Google Fonts link tags here
  vite.config.js
  tailwind.config.js
  package.json
```

---

## 4. Data Schema

### Dataset object
```js
{
  year: number,
  city: string,
  state: string,           // two-letter code
  population: number,
  totalBudget: number,     // whole dollars
  source: string,          // attribution shown in UI
  departments: Department[]
}
```

### Department object (recursive)
```js
{
  id: string,              // stable slug for YoY matching + URL encoding
  name: string,
  amount: number,
  color: string,           // hex, optional
  icon: string,            // emoji, optional
  description: string,     // 1-2 sentences, optional
  departments: Department[] // empty array for leaf nodes
}
```

Top-level export is an array sorted newest-first. `datasets[0]` = current year, `datasets[1]` = prior year for YoY.

---

## 5. Architecture & Data Flow

All data is client-side. No API calls at runtime.

**State in App.jsx:**
- `datasets` — array of year dataset objects
- `yearIdx` — index of active year
- `drillPath` — array of department IDs (current drill trail)
- `perCap` — boolean, per-capita mode toggle
- `yoy` — boolean, year-over-year toggle (default: on)
- `search` — string, filters current drill level
- `hovered` — department ID or null, syncs BudgetFlow ↔ CardGrid
- `importOpen` — boolean

**Derived via useMemo (never stored in state):**
- `curr` — active dataset (`datasets[yearIdx]`)
- `prev` — prior-year dataset (`datasets[yearIdx + 1] ?? null`)
- `node` — department resolved by walking `drillPath` into `curr.departments`
- `depts` — children of `node` (filtered by `search`)
- `crumbs` — array of `{ id, name }` for BreadcrumbBar

---

## 6. Build Order (Core-First)

1. **Data + utils** — `chicago.js`, `format.js`
2. **App state shell + useDrillPath** — navigation works, no UI
3. **CardGrid + BreadcrumbBar** — fully functional app, no visualization yet
4. **HeroStats + NavBar** — all controls wired up
5. **BudgetFlow** — custom SVG visualization
6. **ImportModal** — JSON import
7. **Polish pass** — URL hash sync, search, share button, animations, responsive

---

## 7. Component Specifications

### NavBar
Sticky, 54px, z-100, backdrop-blur. Contains: logo (DM Serif Display, gold #E8C06A), year toggle buttons, search input, Per Resident pill, YoY Compare pill, Share button, Import CTA.

### HeroStats
Five stat cards: Total Budget (+ YoY delta), Per Resident, Top Departments count, Fiscal Year + city/state, Debt & Pension % (highlighted red).

### BudgetFlow (custom SVG)
Full-width SVG. Width from `useChartWidth` ResizeObserver. Height = `Math.max(240, Math.min(520, depts.length * 60))`.

Each department renders as a vertically stacked colored block. Block height ∝ department's share of current level total. Left edge has 3px color stripe matching card. Labels: department name (Mulish) + amount (Space Mono) inside block; hidden if block < 40px tall.

Hover: block brightens, tooltip shows name/amount/%/drill hint. Click: calls `drill(id)` if has children. Hover syncs bidirectionally with CardGrid via `hovered` state lifted to App. Drill animation: blocks fade + scale out, new blocks fade + scale in.

No Recharts dependency — pure SVG + React.

### BreadcrumbBar
Clickable crumbs separated by ›. Each crumb except the last calls `drillTo(i)`. City name always calls `drillTo(0)`. Last crumb is bold, non-interactive.

### CardGrid
Two-column grid. Each card: left border stripe (3px, dept color), icon + name + amount + optional YoY badge, description text, progress bar (width animates 600ms), sub-item count or "leaf" label. Drillable cards have pointer cursor, call `drill(id)` on click. Hover syncs with BudgetFlow.

### ImportModal
Full-screen overlay (backdrop-blur). Schema docs + textarea + Import button. Validates: valid JSON → array (or wraps single object) → at least one entry with non-empty departments. On success: `setDatasets`, reset `yearIdx=0`, `drillPath=[]`. Error message on failure. Closes on backdrop click or Cancel.

---

## 8. Hooks

### useDrillPath(datasets, yearIdx)
Returns: `{ drillPath, drill, drillTo, node, crumbs }`

- `drill(id)` — append id, clear search
- `drillTo(i)` — slice drillPath to length i
- URL sync: on every drillPath/yearIdx change → `window.history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify({ year, path })))`
- On mount: parse hash, restore state; invalid hash silently ignored

### useChartWidth(ref)
ResizeObserver on container div ref. Returns pixel width as state. Used by BudgetFlow.

---

## 9. Utility Functions (format.js)

- `fmt(amount, perCap, population)` — formats as $X.XXB / $X.XM / $XK; when perCap=true divides by population, appends /res; values ≥ $1000/res show as $X.Xk/res
- `pctOf(amount, total)` — returns "X.X%" string
- `yoyPct(current, prior)` — returns percentage change number or null if prior is null/undefined

---

## 10. Feature Interactions

**Drill-down:**
- `drill(id)` appends id to drillPath, clears search
- `drillTo(i)` slices drillPath to length i
- City name in breadcrumb always calls `drillTo(0)`
- Leaf nodes not drillable (empty departments[])

**YoY Comparison (default: on):**
- Each card shows ↑X.X% (green #34D399) or ↓X.X% (red #F87171)
- Only computed where prior-year dataset has matching IDs
- HeroStats total budget card also shows delta

**Per-Capita (default: off):**
- When on, all fmt() calls receive perCap=true + population
- Applies to cards, BudgetFlow labels/tooltip, HeroStats

**Search:**
- Filters depts at current level only (name + description, case-insensitive)
- Cleared on every drill()
- Empty state distinguishes "no results" vs "leaf node"

**Share:**
- Copies window.location.href (already has hash from URL sync) to clipboard
- Shows "Copied!" for 2.2 seconds

**Import:**
- JSON.parse → validate → sort newest-first → setDatasets
- Single object auto-wrapped in array
- Reset yearIdx=0, drillPath=[]

---

## 11. Design System

### Colors
| Token | Hex | Usage |
|-------|-----|-------|
| Background | #060A12 | Page background |
| Surface | #090D1A | Cards and panels |
| Border | #0F1826 | Dividers |
| Border Hover | #1A2E4A | Card hover |
| Text Primary | #CBD5E8 | Headlines, values |
| Text Muted | #4F617A | Labels, descriptions |
| Text Dim | #2E4170 | Placeholders |
| Gold | #E8C06A | Brand accent, active states |
| Gold Dark | #C8A040 | Secondary gold |
| Positive | #34D399 | YoY increase |
| Negative | #F87171 | YoY decrease, debt stat |

### Typography
| Font | Usage |
|------|-------|
| DM Serif Display | Logo, H1, panel titles |
| Space Mono | All monetary values, %, year labels |
| Mulish | Body, labels, nav, cards |

### Department Colors
| Category | Color |
|----------|-------|
| Public Safety | #FF4757 |
| Infrastructure | #FFA502 |
| Health & Human Services | #A29BFE |
| Education & Culture | #2196F3 |
| Economic Development | #26de81 |
| Administration | #778CA3 |
| Debt & Pension | #B2BEC3 |

### Animation
- Card grid: fadeUp 220ms ease (opacity 0→1, translateY 9px→0)
- Progress bar: width 600ms cubic-bezier(0.16, 1, 0.3, 1)
- Card hover: translateY(-1px), box-shadow 0 4px 20px rgba(0,0,0,.4)
- Nav pills: 140ms all

---

## 12. Chicago Data (Pre-loaded)

FY2024: $16.77B total, population 2,696,555

| Department | Amount | % |
|------------|--------|---|
| Public Safety | $3.22B | 19.2% |
| Infrastructure & Transit | $4.18B | 24.9% |
| Health & Human Services | $1.84B | 11.0% |
| Education & Culture | $0.98B | 5.8% |
| Economic Development | $1.24B | 7.4% |
| City Administration | $1.42B | 8.5% |
| Debt & Pension | $3.89B | 23.2% |

FY2023 included at top-level department granularity (enables YoY badges). Sub-department YoY is v1.1.

Key notes:
- Aviation ($1.89B) is enterprise-funded — noted in description
- TIF Districts ($620M) explicitly broken out
- Debt & Pension surfaced as dedicated hero stat
- CPD sub-line includes Youth Intervention

---

## 13. Out of Scope (v1)

- Deployment configuration
- Additional cities (Houston, NYC, LA)
- PDF ingestion pipeline
- Side-by-side city comparison
- Embeddable widget
- Sub-department YoY (requires richer FY2023 data)
- Server-side rendering
