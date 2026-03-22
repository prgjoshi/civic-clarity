# CivicLedger Design Spec
**Date:** 2026-03-21
**Version:** 1.1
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
| Visualization | Custom SVG (no Recharts — not in dependencies) |
| Fonts | Google Fonts CDN: DM Serif Display, Space Mono, Mulish |
| State | useState + useMemo in App.jsx (no global store) |
| URL sync | window.history.replaceState with hash encoding (built into useDrillPath from the start) |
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
      BudgetFlow.jsx        # Custom SVG visualization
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
  amount: number,          // whole dollars
  color: string,           // hex color — stored directly on the object in chicago.js
  icon: string,            // emoji
  description: string,     // 1-2 sentences (optional on sub-departments)
  departments: Department[] // empty array [] for leaf nodes
}
```

**Color resolution:** Each department object in `chicago.js` carries its own `color` hex string. No lookup table or utility function is needed — components read `dept.color` directly. For imported city data where `color` is absent on a department, inherit from the nearest ancestor that carries the field; if no ancestor has a color (i.e., a top-level department with no `color`), fall back to `#778CA3`. The import validator does not require `color` — this resolution happens at render time.

Top-level export is an array sorted newest-first. `datasets[0]` = current year, `datasets[1]` = prior year for YoY.

---

## 5. Architecture & Data Flow

All data is client-side. No API calls at runtime.

**State in App.jsx:**
- `datasets` — array of year dataset objects (initialized from chicago.js)
- `yearIdx` — index of active year (default: 0)
- `perCap` — boolean, per-capita mode (default: false)
- `yoy` — boolean, year-over-year toggle (default: true)
- `search` — string, filters current drill level (default: "")
- `hovered` — department ID string or null, syncs BudgetFlow ↔ CardGrid
- `importOpen` — boolean (default: false)

**From useDrillPath hook** (called in App, not separate useState):
- `drillPath` — array of department ID strings
- `drill(id)` — append id, clear search via callback
- `drillTo(i)` — slice drillPath to length i (i=0 resets to root)
- `node` — current department resolved by walking drillPath into curr.departments
- `crumbs` — array of `{ id, name }` for BreadcrumbBar

`useDrillPath` owns `drillPath` state internally. App calls the hook and destructures its return values. `node` and `crumbs` are computed inside the hook (not as useMemo in App). URL sync runs inside the hook.

**Derived via useMemo in App.jsx:**
- `curr` — active dataset (`datasets[yearIdx]`)
- `prev` — prior-year dataset (`datasets[yearIdx + 1] ?? null`)
- `depts` — `node.departments` filtered by `search` (case-insensitive match on name + description)

---

## 6. Build Order (Core-First)

1. **Data + utils** — `chicago.js`, `format.js`
2. **App state shell + useDrillPath** — navigation works, URL sync included from the start
3. **CardGrid + BreadcrumbBar** — fully functional drill-down app, no visualization yet
4. **HeroStats + NavBar** — all controls wired up
5. **BudgetFlow** — custom SVG visualization
6. **ImportModal** — JSON import
7. **Polish pass** — animations, responsive, edge cases, validate all features end-to-end

---

## 7. Component Specifications

### NavBar
Props: `{ datasets, yearIdx, setYearIdx, search, onSearch, perCap, setPerCap, yoy, setYoy, onShare, onImport }`

Sticky, 54px, z-100, backdrop-blur. Contains: logo (DM Serif Display, gold #E8C06A), year toggle buttons (one per dataset, active highlighted gold), search input, Per Resident pill toggle, YoY Compare pill toggle, Share button (calls `onShare`), Import CTA (calls `onImport`).

The search input must be a controlled React input: `<input value={search} onChange={e => onSearch(e.target.value)} />`. This ensures that when the parent sets `search` to `""` (on drill), the input field clears automatically without any additional ref or imperative logic.

### HeroStats
Props: `{ curr, prev, yoy, perCap }`

Five stat cards:
1. **Total Budget** — `fmt(curr.totalBudget)` + YoY % delta when yoy=true
2. **Per Resident** — `fmt(curr.totalBudget, true, curr.population)` + population label
3. **Top Departments** — count of `curr.departments.length` (always root level, regardless of drill depth)
4. **Fiscal Year** — `curr.year` + `curr.city, curr.state`
5. **Debt & Pension** — percentage of total budget allocated to the department with id `"debt-pension"`, highlighted red (#F87171). If no department with id `"debt-pension"` exists in `curr.departments` (e.g., imported city data with a different id), render `—` for the value and omit the red highlight.

### BudgetFlow (custom SVG)
Props: `{ depts, curr, perCap, hovered, onHover, onDrill }`

Full-width SVG. Width from `useChartWidth` ResizeObserver on a wrapper div. Height = `Math.max(240, Math.min(520, allDepts.length * 60))` where `allDepts` is the unfiltered department list at the current level — height does NOT change when search filters reduce visible departments.

Each department renders as a vertically stacked colored block. Block height ∝ `dept.amount / sum(allDepts.map(d => d.amount))`. Left edge has 3px color stripe. Labels inside block: department name (Mulish) + amount (Space Mono). Labels hidden if block height < 40px.

Hover: block brightens, tooltip shows name/amount/% of total/"Click to drill down" if `dept.departments.length > 0`. Click: calls `onDrill(dept.id)` if has children. Hover calls `onHover(dept.id)` on enter, `onHover(null)` on leave. `hovered` prop highlights matching block.

Drill animation: blocks fade + scale out (150ms), new blocks fade + scale in (220ms).

### BreadcrumbBar
Props: `{ crumbs, cityName, drillTo }`

Renders: `[cityName] › [crumb[0].name] › [crumb[1].name] › ...`

City name calls `drillTo(0)`. Each interior crumb at index `i` calls `drillTo(i + 1)` — this slices drillPath to retain the first `i+1` entries. Last crumb is bold, non-interactive. Separator character: ›

### CardGrid
Props: `{ depts, curr, prev, perCap, yoy, hovered, onHover, onDrill, search }`

Two-column grid. Each card:
- Left border stripe (3px, `dept.color`)
- Row 1: `dept.icon` + `dept.name` + `fmt(dept.amount, perCap, curr.population)` + optional YoY badge
- `dept.description` text (if present)
- Progress bar: `width: pctOf(dept.amount, curr.totalBudget)`, animates 600ms
- Sub-item count label: `${dept.departments.length} sub-items` or "leaf" if empty

Drillable cards (`dept.departments.length > 0`): pointer cursor, calls `onDrill(dept.id)` on click. `hovered === dept.id` applies hover highlight styles. Hover calls `onHover(dept.id)` on enter, `onHover(null)` on leave.

Empty state: if `depts.length === 0` and `search !== ""` → show "No departments match your search." If `depts.length === 0` and `search === ""` → show "No sub-departments." (leaf node reached through filtering edge case)

### ImportModal
Props: `{ open, onClose, onImport }`

Full-screen overlay (backdrop-blur). Schema reference section + textarea + Import button + Cancel button + error message area. Closes on backdrop click or Cancel. Validates on Import click:
1. Valid JSON (`JSON.parse`)
2. Result is array (single object auto-wrapped in array)
3. At least one entry with `departments.length > 0`

On success: calls `onImport(sortedArr)` — parent sorts newest-first and resets state. Error message replaces previous on each failed attempt.

---

## 8. Hooks

### useDrillPath({ curr, onClearSearch })
Owns `drillPath` state internally (useState). Handles drillPath URL write-sync and initial drillPath restoration.

Returns: `{ drillPath, drill, drillTo, node, crumbs }`

- `drill(id)` — appends id to drillPath, calls `onClearSearch()`
- `drillTo(i)` — sets drillPath to `drillPath.slice(0, i)`. `i=0` → root. `i` is the target drillPath length, not a crumb index.
- `node` — result of walking drillPath into `curr.departments` recursively. At root (drillPath=[]), returns a synthetic root object `{ departments: curr.departments }`.
- `crumbs` — array of `{ id, name }` built by walking drillPath. crumbs[0] = first dept drilled, etc. BreadcrumbBar calling `drillTo(i+1)` for crumbs[i] keeps the first i+1 drillPath entries.

**URL write-sync:** On every drillPath change, calls:
```js
window.history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify({ year: curr.year, path: drillPath })))
```

**URL restoration on mount:** Year restoration requires `datasets` and `setYearIdx`, which live in App. Therefore, year restoration is handled in App.jsx — not inside the hook — via a one-time `useEffect` on mount:
```js
useEffect(() => {
  try {
    const { year, path } = JSON.parse(decodeURIComponent(window.location.hash.slice(1)));
    const idx = datasets.findIndex(d => d.year === year);
    if (idx !== -1) setYearIdx(idx);
    // drillPath restoration: pass initialPath to useDrillPath via a useState initializer
  } catch {}
}, []); // runs once on mount only
```
The hook accepts an optional `initialPath` parameter (default `[]`) used as the `useState` initial value for `drillPath`. App computes `initialPath` from the hash before the first render (or passes `[]` if hash is absent/invalid). Invalid hash silently ignored.

### useChartWidth(ref)
ResizeObserver on a container div ref. Returns pixel width as state. Initialized to `ref.current?.offsetWidth ?? 0`. Used by BudgetFlow.

---

## 9. Utility Functions (format.js)

### `fmt(amount, perCap = false, population = null)`
When `perCap = true`: divides `amount` by `population` first, then formats as per-capita:
- Result ≥ 1000: `$X.Xk/res` (one decimal)
- Result < 1000: `$X/res` (whole number, no decimals)

When `perCap = false` (default), formats raw dollar amount:
- amount ≥ 1_000_000_000: `$X.XXB` (two decimals)
- amount ≥ 1_000_000: `$X.XM` (one decimal)
- amount ≥ 1_000: `$XK` (whole number, no decimals)
- amount < 1_000: `$X` (whole number)

### `pctOf(amount, total)`
Returns string: `((amount / total) * 100).toFixed(1) + "%"`

### `yoyPct(current, prior)`
Returns `((current - prior) / prior) * 100` as a number (whole-number percentage units, e.g., `5.3` means 5.3%). Returns `null` if `prior` is null, undefined, or 0.

**At the call site:** The returned number is formatted as `"↑" + value.toFixed(1) + "%"` (positive) or `"↓" + Math.abs(value).toFixed(1) + "%"` (negative). The sign of the returned number determines the badge direction — positive = up, negative = down.

---

## 10. Feature Interactions

**Drill-down:**
- `drill(id)` appends id to drillPath, clears search (via hook's `onClearSearch` callback → App sets `search("")` → NavBar input clears because `search` prop is now "")
- `drillTo(i)` slices drillPath to length i
- City name in BreadcrumbBar always calls `drillTo(0)` (empty drillPath = root view)
- Leaf nodes not drillable (`dept.departments.length === 0`)

**YoY Comparison (default: on):**
- Each card shows badge computed via `yoyPct(curr_dept.amount, prev_dept?.amount)`
- `prev_dept` found by matching `dept.id` in `prev.departments` — null if not found
- Only works at top level in v1 (FY2023 data has top-level departments only)
- HeroStats total budget card also shows YoY delta when yoy=true

**Per-Capita (default: off):**
- When on, all `fmt()` calls receive `perCap=true` + `curr.population`
- Applies to cards, BudgetFlow labels + tooltip, HeroStats

**Search:**
- Filters `depts` derived value in App (name + description, case-insensitive)
- NavBar `onSearch(value)` → App sets `search(value)`
- Cleared when `drill()` calls `onClearSearch` → App sets `search("")`
- BudgetFlow height uses unfiltered dept count (stable during search)

**Share:**
- Copies `window.location.href` (already has hash from URL sync) to clipboard
- Shows "Copied!" for 2.2 seconds

**Import:**
- On success: `onImport(arr)` → App calls `setDatasets(arr.sort((a,b) => b.year - a.year))`, `setYearIdx(0)`, `drillTo(0)`, `setSearch("")`, `setImportOpen(false)`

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

### Animation
- Card grid: fadeUp 220ms ease (opacity 0→1, translateY 9px→0)
- Progress bar: width 600ms cubic-bezier(0.16, 1, 0.3, 1)
- Card hover: translateY(-1px), box-shadow 0 4px 20px rgba(0,0,0,.4)
- Nav pills: 140ms all

---

## 12. Chicago Budget Data (Pre-loaded)

Source: Chicago Office of Budget & Management public documents. All figures approximate.

### FY2024 — $16.77B total, population 2,696,555

```js
[
  {
    id: "public-safety", name: "Public Safety", amount: 3_220_000_000,
    color: "#FF4757", icon: "🛡️",
    description: "Police, fire, and emergency services protecting Chicago's residents.",
    departments: [
      {
        id: "police", name: "Chicago Police Department", amount: 1_940_000_000,
        color: "#FF4757", icon: "👮",
        description: "Patrol, investigations, and community policing across 22 districts.",
        departments: [
          { id: "cpd-operations", name: "CPD Operations", amount: 1_700_000_000, color: "#FF4757", icon: "🚔", description: "", departments: [] },
          { id: "youth-intervention", name: "Youth Intervention Programs", amount: 240_000_000, color: "#FF6B7A", icon: "🤝", description: "Violence interruption, mentorship, and youth diversion programs.", departments: [] }
        ]
      },
      { id: "fire", name: "Chicago Fire Department", amount: 850_000_000, color: "#FF6348", icon: "🚒", description: "Fire suppression, emergency medical services, and hazmat response.", departments: [] },
      { id: "emergency-mgmt", name: "Emergency Management & Communications", amount: 430_000_000, color: "#FF7F50", icon: "📡", description: "911 dispatch, emergency preparedness, and city-wide crisis coordination.", departments: [] }
    ]
  },
  {
    id: "infrastructure", name: "Infrastructure & Transit", amount: 4_180_000_000,
    color: "#FFA502", icon: "🏗️",
    description: "Roads, water, aviation, and public transit keeping Chicago moving.",
    departments: [
      { id: "aviation", name: "Chicago Aviation (O'Hare & Midway)", amount: 1_890_000_000, color: "#FFA502", icon: "✈️", description: "Enterprise-funded airport operations — not drawn from taxpayer appropriations.", departments: [] },
      { id: "water", name: "Water Management", amount: 820_000_000, color: "#FFB732", icon: "💧", description: "Water treatment, distribution, and sewer infrastructure for 2.7M residents.", departments: [] },
      { id: "transportation", name: "Transportation", amount: 680_000_000, color: "#FFC94A", icon: "🛣️", description: "Street maintenance, traffic signals, bridges, and bike infrastructure.", departments: [] },
      { id: "transit", name: "Transit Support (CTA)", amount: 790_000_000, color: "#FFDC62", icon: "🚇", description: "City contribution to CTA bus and rail operations.", departments: [] }
    ]
  },
  {
    id: "health-human-services", name: "Health & Human Services", amount: 1_840_000_000,
    color: "#A29BFE", icon: "❤️",
    description: "Public health, housing, and social support systems for Chicago residents.",
    departments: [
      { id: "public-health", name: "Public Health", amount: 420_000_000, color: "#A29BFE", icon: "🏥", description: "Disease prevention, mental health programs, and community health centers.", departments: [] },
      { id: "family-services", name: "Family & Support Services", amount: 510_000_000, color: "#B2ACFE", icon: "👨‍👩‍👧", description: "Domestic violence services, homeless outreach, and senior programs.", departments: [] },
      { id: "housing", name: "Housing", amount: 520_000_000, color: "#C2BEFE", icon: "🏠", description: "Affordable housing development, rental assistance, and homeownership programs.", departments: [] },
      { id: "dhs", name: "Human Services", amount: 390_000_000, color: "#BDB0FE", icon: "🙌", description: "Workforce development, food access, and community services.", departments: [] }
    ]
  },
  {
    id: "education-culture", name: "Education & Culture", amount: 980_000_000,
    color: "#2196F3", icon: "📚",
    description: "Libraries, parks, youth programs, and arts enriching Chicago communities.",
    departments: [
      { id: "parks", name: "Chicago Park District Support", amount: 380_000_000, color: "#2196F3", icon: "🌳", description: "City contribution to park operations, facilities, and programming.", departments: [] },
      { id: "libraries", name: "Chicago Public Library", amount: 190_000_000, color: "#42A5F5", icon: "📖", description: "80 branches providing free access to books, digital resources, and programs.", departments: [] },
      { id: "youth-programs", name: "Youth Programs & After School", amount: 250_000_000, color: "#64B5F6", icon: "🎒", description: "After-school programming, summer camps, and youth development initiatives.", departments: [] },
      { id: "arts", name: "Cultural Affairs & Special Events", amount: 160_000_000, color: "#90CAF9", icon: "🎨", description: "Public art, festivals, and support for Chicago's creative economy.", departments: [] }
    ]
  },
  {
    id: "economic-development", name: "Economic Development", amount: 1_240_000_000,
    color: "#26de81", icon: "📈",
    description: "Planning, tax-increment financing, and workforce investment driving growth.",
    departments: [
      { id: "planning", name: "Planning & Development", amount: 370_000_000, color: "#26de81", icon: "🏙️", description: "Zoning, neighborhood planning, and business attraction.", departments: [] },
      { id: "tif", name: "TIF Districts", amount: 620_000_000, color: "#4aea98", icon: "🏦", description: "Tax-increment financing reinvested in 130+ designated development zones across the city.", departments: [] },
      { id: "workforce", name: "Workforce Development", amount: 250_000_000, color: "#6ef0ad", icon: "💼", description: "Job training, apprenticeship programs, and employment services.", departments: [] }
    ]
  },
  {
    id: "administration", name: "City Administration", amount: 1_420_000_000,
    color: "#778CA3", icon: "🏛️",
    description: "Core city operations: finance, legal, technology, and city leadership.",
    departments: [
      { id: "finance", name: "Finance", amount: 310_000_000, color: "#778CA3", icon: "💰", description: "Revenue collection, budget management, and financial reporting.", departments: [] },
      { id: "law", name: "Department of Law", amount: 180_000_000, color: "#8A9BB0", icon: "⚖️", description: "Legal representation, contract review, and city litigation.", departments: [] },
      { id: "doit", name: "Innovation & Technology", amount: 240_000_000, color: "#9DAABD", icon: "💻", description: "City IT infrastructure, digital services, and cybersecurity.", departments: [] },
      { id: "mayor", name: "Mayor's Office & City Council", amount: 290_000_000, color: "#B0B9CA", icon: "🏢", description: "Executive office, 50 aldermanic offices, and legislative operations.", departments: [] },
      { id: "hr", name: "Human Resources", amount: 400_000_000, color: "#C3C8D7", icon: "👥", description: "City workforce management, benefits administration, and labor relations.", departments: [] }
    ]
  },
  {
    id: "debt-pension", name: "Debt & Pension Obligations", amount: 3_890_000_000,
    color: "#B2BEC3", icon: "📉",
    description: "Bond debt service and pension contributions — 23.2% of total budget, Chicago's largest structural fiscal challenge.",
    departments: [
      { id: "bond-service", name: "Bond & Debt Service", amount: 1_890_000_000, color: "#B2BEC3", icon: "🏦", description: "Principal and interest payments on outstanding city bonds.", departments: [] },
      { id: "pension", name: "Pension Contributions", amount: 2_000_000_000, color: "#C8D0D4", icon: "👴", description: "Required contributions to four city employee pension funds.", departments: [] }
    ]
  }
]
```

### FY2023 — $15.89B total, population 2,696,555

Top-level departments only (sub-department YoY is v1.1):

| id | name | amount |
|----|------|--------|
| public-safety | Public Safety | $3,080,000,000 |
| infrastructure | Infrastructure & Transit | $3,950,000,000 |
| health-human-services | Health & Human Services | $1,720,000,000 |
| education-culture | Education & Culture | $910,000,000 |
| economic-development | Economic Development | $1,170,000,000 |
| administration | City Administration | $1,350,000,000 |
| debt-pension | Debt & Pension Obligations | $3,710,000,000 |

FY2023 departments carry the same `color`, `icon`, and `description` values as FY2024 — only `amount` changes.

---

## 13. Out of Scope (v1)

- Deployment configuration
- Additional cities (Houston, NYC, LA)
- PDF ingestion pipeline
- Side-by-side city comparison
- Embeddable widget
- Sub-department YoY (requires richer FY2023 nested data)
- Server-side rendering
