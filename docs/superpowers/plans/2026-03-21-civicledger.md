# CivicLedger Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a client-side React city budget transparency platform with Chicago FY2024/FY2023 data, custom SVG visualization, drill-down navigation, and JSON import.

**Architecture:** Single-page app, all state in App.jsx, derived values via useMemo. Custom SVG stacked proportional blocks replace Recharts. useDrillPath hook owns drillPath state and URL hash write-sync; App.jsx handles year restoration on mount.

**Tech Stack:** React 18, Vite 5, Tailwind CSS v3, Vitest (unit tests), no chart library

**Spec:** `docs/superpowers/specs/2026-03-21-civicledger-design.md`

---

## File Map

| File | Responsibility |
|------|---------------|
| `index.html` | Google Fonts link tags |
| `vite.config.js` | Vite + Vitest config |
| `tailwind.config.js` | Content paths |
| `src/main.jsx` | React entry point |
| `src/App.jsx` | All state, derived values, layout, URL restoration |
| `src/data/chicago.js` | Chicago FY2024 + FY2023 budget data |
| `src/utils/format.js` | fmt(), pctOf(), yoyPct() |
| `src/utils/format.test.js` | Vitest unit tests for format.js |
| `src/hooks/useDrillPath.js` | drillPath state, drill/drillTo, node/crumbs, URL write-sync |
| `src/hooks/useChartWidth.js` | ResizeObserver → pixel width |
| `src/components/BreadcrumbBar.jsx` | Clickable drill-path crumbs |
| `src/components/CardGrid.jsx` | 2-col department cards |
| `src/components/HeroStats.jsx` | 5 summary stat cards |
| `src/components/NavBar.jsx` | Controls: year, search, toggles, share, import |
| `src/components/BudgetFlow.jsx` | Custom SVG stacked proportional blocks |
| `src/components/ImportModal.jsx` | JSON paste + validation overlay |

---

## Task 0: Scaffold Project

**Files:**
- Modify: `index.html`
- Modify: `vite.config.js`
- Modify: `tailwind.config.js`
- Modify: `src/index.css`
- Create: `src/main.jsx`
- Create: `src/App.jsx`

- [ ] **Step 1: Initialize Vite project in the repo root**

```bash
cd ~/civic-clarity
npm create vite@latest . -- --template react
# When prompted "Current directory is not empty. Remove existing files and continue?" → select "Ignore files and continue"
npm install
```

- [ ] **Step 2: Install Tailwind and Vitest**

```bash
npm install -D tailwindcss postcss autoprefixer vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom
npx tailwindcss init -p
```

- [ ] **Step 3: Configure tailwind.config.js**

Replace the file contents:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {} },
  plugins: [],
}
```

- [ ] **Step 4: Add Tailwind directives to src/index.css**

Replace file contents entirely:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* { box-sizing: border-box; }

body {
  margin: 0;
  background-color: #060A12;
  color: #CBD5E8;
  font-family: 'Mulish', sans-serif;
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(9px); }
  to   { opacity: 1; transform: translateY(0); }
}

.fade-up { animation: fadeUp 220ms ease both; }
```

- [ ] **Step 5: Add Google Fonts and update index.html**

Replace `<head>` content in `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CivicLedger</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Space+Mono:wght@400;700&family=Mulish:wght@300;400;600;700;800&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Configure Vitest in vite.config.js**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.js',
  },
})
```

- [ ] **Step 7: Create test setup file**

Create `src/test-setup.js`:

```js
import '@testing-library/jest-dom'
```

- [ ] **Step 8: Add test script to package.json**

In `package.json`, add to the `scripts` object:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 9: Replace boilerplate App.jsx with a shell**

```jsx
// src/App.jsx
export default function App() {
  return <div style={{ minHeight: '100vh', background: '#060A12' }}>CivicLedger loading…</div>
}
```

- [ ] **Step 10: Verify dev server starts**

```bash
npm run dev
```

Expected: Server starts on http://localhost:5173. Browser shows dark page with "CivicLedger loading…" text.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: scaffold Vite+React project with Tailwind and Vitest"
```

---

## Task 1: Utility Functions (format.js)

**Files:**
- Create: `src/utils/format.js`
- Create: `src/utils/format.test.js`

- [ ] **Step 1: Write failing tests**

Create `src/utils/format.test.js`:

```js
import { describe, it, expect } from 'vitest'
import { fmt, pctOf, yoyPct } from './format'

describe('fmt — dollar amounts', () => {
  it('formats billions with two decimals', () => {
    expect(fmt(16_770_000_000)).toBe('$16.77B')
    expect(fmt(3_890_000_000)).toBe('$3.89B')
    expect(fmt(1_000_000_000)).toBe('$1.00B')
  })
  it('formats millions with one decimal', () => {
    expect(fmt(980_000_000)).toBe('$980.0M')
    expect(fmt(500_000_000)).toBe('$500.0M')
    expect(fmt(1_000_000)).toBe('$1.0M')
  })
  it('formats thousands as whole number', () => {
    expect(fmt(500_000)).toBe('$500K')
    expect(fmt(1_000)).toBe('$1K')
  })
  it('formats sub-thousand as whole number', () => {
    expect(fmt(999)).toBe('$999')
    expect(fmt(0)).toBe('$0')
  })
})

describe('fmt — per capita', () => {
  const pop = 2_696_555
  it('formats per-capita >= 1000 as k/res with one decimal', () => {
    // $16.77B / 2,696,555 ≈ $6,219/res → $6.2k/res
    expect(fmt(16_770_000_000, true, pop)).toBe('$6.2k/res')
  })
  it('formats per-capita < 1000 as $/res whole number', () => {
    // $500,000 / 2,696,555 ≈ $0.19/res → rounds to $0/res
    expect(fmt(500_000, true, pop)).toBe('$0/res')
    // $980,000,000 / 2,696,555 ≈ $363/res
    expect(fmt(980_000_000, true, pop)).toBe('$363/res')
  })
})

describe('pctOf', () => {
  it('returns one-decimal percentage string', () => {
    expect(pctOf(3_220_000_000, 16_770_000_000)).toBe('19.2%')
    expect(pctOf(500, 1000)).toBe('50.0%')
  })
})

describe('yoyPct', () => {
  it('returns whole-number percentage change', () => {
    // (3.22B - 3.08B) / 3.08B * 100 ≈ 4.545...
    expect(yoyPct(3_220_000_000, 3_080_000_000)).toBeCloseTo(4.545, 1)
  })
  it('returns negative for decrease', () => {
    expect(yoyPct(900, 1000)).toBeCloseTo(-10, 1)
  })
  it('returns null when prior is null', () => {
    expect(yoyPct(1000, null)).toBeNull()
  })
  it('returns null when prior is undefined', () => {
    expect(yoyPct(1000, undefined)).toBeNull()
  })
  it('returns null when prior is 0', () => {
    expect(yoyPct(1000, 0)).toBeNull()
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm run test
```

Expected: FAIL — "Cannot find module './format'"

- [ ] **Step 3: Implement format.js**

Create `src/utils/format.js`:

```js
export function fmt(amount, perCap = false, population = null) {
  if (perCap && population) {
    const perRes = amount / population
    if (perRes >= 1000) return `$${(perRes / 1000).toFixed(1)}k/res`
    return `$${Math.round(perRes)}/res`
  }
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`
  if (amount >= 1_000_000)     return `$${(amount / 1_000_000).toFixed(1)}M`
  if (amount >= 1_000)         return `$${Math.round(amount / 1_000)}K`
  return `$${Math.round(amount)}`
}

export function pctOf(amount, total) {
  return `${((amount / total) * 100).toFixed(1)}%`
}

export function yoyPct(current, prior) {
  if (prior == null || prior === 0) return null
  return ((current - prior) / prior) * 100
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm run test
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/format.js src/utils/format.test.js
git commit -m "feat: add format utility functions with tests"
```

---

## Task 2: Chicago Budget Data

**Files:**
- Create: `src/data/chicago.js`

- [ ] **Step 1: Create chicago.js with FY2024 department tree**

Create `src/data/chicago.js`. The file exports a `CHICAGO` constant — an array sorted newest-first containing two dataset objects.

**FY2024 dataset** (totalBudget: 16_770_000_000, population: 2_696_555, source: "Chicago OMB FY2024 Adopted Budget (approx.)"):

```js
export const CHICAGO = [
  {
    year: 2024,
    city: 'Chicago',
    state: 'IL',
    population: 2_696_555,
    totalBudget: 16_770_000_000,
    source: 'Chicago OMB FY2024 Adopted Budget (approx.)',
    departments: [
      {
        id: 'public-safety',
        name: 'Public Safety',
        amount: 3_220_000_000,
        color: '#FF4757',
        icon: '🛡️',
        description: 'Police, fire, and emergency services protecting Chicago\'s residents.',
        departments: [
          {
            id: 'police',
            name: 'Chicago Police Department',
            amount: 1_940_000_000,
            color: '#FF4757',
            icon: '👮',
            description: 'Patrol, investigations, and community policing across 22 districts.',
            departments: [
              { id: 'cpd-operations', name: 'CPD Operations', amount: 1_700_000_000, color: '#FF4757', icon: '🚔', description: 'Day-to-day patrol, investigations, and district operations.', departments: [] },
              { id: 'youth-intervention', name: 'Youth Intervention Programs', amount: 240_000_000, color: '#FF6B7A', icon: '🤝', description: 'Violence interruption, mentorship, and youth diversion programs.', departments: [] },
            ],
          },
          { id: 'fire', name: 'Chicago Fire Department', amount: 850_000_000, color: '#FF6348', icon: '🚒', description: 'Fire suppression, emergency medical services, and hazmat response.', departments: [] },
          { id: 'emergency-mgmt', name: 'Emergency Management & Communications', amount: 430_000_000, color: '#FF7F50', icon: '📡', description: '911 dispatch, emergency preparedness, and city-wide crisis coordination.', departments: [] },
        ],
      },
      {
        id: 'infrastructure',
        name: 'Infrastructure & Transit',
        amount: 4_180_000_000,
        color: '#FFA502',
        icon: '🏗️',
        description: 'Roads, water, aviation, and public transit keeping Chicago moving.',
        departments: [
          { id: 'aviation', name: 'Chicago Aviation (O\'Hare & Midway)', amount: 1_890_000_000, color: '#FFA502', icon: '✈️', description: 'Enterprise-funded airport operations — not drawn from taxpayer appropriations.', departments: [] },
          { id: 'water', name: 'Water Management', amount: 820_000_000, color: '#FFB732', icon: '💧', description: 'Water treatment, distribution, and sewer infrastructure for 2.7M residents.', departments: [] },
          { id: 'transportation', name: 'Transportation', amount: 680_000_000, color: '#FFC94A', icon: '🛣️', description: 'Street maintenance, traffic signals, bridges, and bike infrastructure.', departments: [] },
          { id: 'transit', name: 'Transit Support (CTA)', amount: 790_000_000, color: '#FFDC62', icon: '🚇', description: 'City contribution to CTA bus and rail operations.', departments: [] },
        ],
      },
      {
        id: 'health-human-services',
        name: 'Health & Human Services',
        amount: 1_840_000_000,
        color: '#A29BFE',
        icon: '❤️',
        description: 'Public health, housing, and social support systems for Chicago residents.',
        departments: [
          { id: 'public-health', name: 'Public Health', amount: 420_000_000, color: '#A29BFE', icon: '🏥', description: 'Disease prevention, mental health programs, and community health centers.', departments: [] },
          { id: 'family-services', name: 'Family & Support Services', amount: 510_000_000, color: '#B2ACFE', icon: '👨‍👩‍👧', description: 'Domestic violence services, homeless outreach, and senior programs.', departments: [] },
          { id: 'housing', name: 'Housing', amount: 520_000_000, color: '#C2BEFE', icon: '🏠', description: 'Affordable housing development, rental assistance, and homeownership programs.', departments: [] },
          { id: 'dhs', name: 'Human Services', amount: 390_000_000, color: '#BDB0FE', icon: '🙌', description: 'Workforce development, food access, and community services.', departments: [] },
        ],
      },
      {
        id: 'education-culture',
        name: 'Education & Culture',
        amount: 980_000_000,
        color: '#2196F3',
        icon: '📚',
        description: 'Libraries, parks, youth programs, and arts enriching Chicago communities.',
        departments: [
          { id: 'parks', name: 'Chicago Park District Support', amount: 380_000_000, color: '#2196F3', icon: '🌳', description: 'City contribution to park operations, facilities, and programming.', departments: [] },
          { id: 'libraries', name: 'Chicago Public Library', amount: 190_000_000, color: '#42A5F5', icon: '📖', description: '80 branches providing free access to books, digital resources, and programs.', departments: [] },
          { id: 'youth-programs', name: 'Youth Programs & After School', amount: 250_000_000, color: '#64B5F6', icon: '🎒', description: 'After-school programming, summer camps, and youth development initiatives.', departments: [] },
          { id: 'arts', name: 'Cultural Affairs & Special Events', amount: 160_000_000, color: '#90CAF9', icon: '🎨', description: 'Public art, festivals, and support for Chicago\'s creative economy.', departments: [] },
        ],
      },
      {
        id: 'economic-development',
        name: 'Economic Development',
        amount: 1_240_000_000,
        color: '#26de81',
        icon: '📈',
        description: 'Planning, tax-increment financing, and workforce investment driving growth.',
        departments: [
          { id: 'planning', name: 'Planning & Development', amount: 370_000_000, color: '#26de81', icon: '🏙️', description: 'Zoning, neighborhood planning, and business attraction.', departments: [] },
          { id: 'tif', name: 'TIF Districts', amount: 620_000_000, color: '#4aea98', icon: '🏦', description: 'Tax-increment financing reinvested in 130+ designated development zones across the city.', departments: [] },
          { id: 'workforce', name: 'Workforce Development', amount: 250_000_000, color: '#6ef0ad', icon: '💼', description: 'Job training, apprenticeship programs, and employment services.', departments: [] },
        ],
      },
      {
        id: 'administration',
        name: 'City Administration',
        amount: 1_420_000_000,
        color: '#778CA3',
        icon: '🏛️',
        description: 'Core city operations: finance, legal, technology, and city leadership.',
        departments: [
          { id: 'finance', name: 'Finance', amount: 310_000_000, color: '#778CA3', icon: '💰', description: 'Revenue collection, budget management, and financial reporting.', departments: [] },
          { id: 'law', name: 'Department of Law', amount: 180_000_000, color: '#8A9BB0', icon: '⚖️', description: 'Legal representation, contract review, and city litigation.', departments: [] },
          { id: 'doit', name: 'Innovation & Technology', amount: 240_000_000, color: '#9DAABD', icon: '💻', description: 'City IT infrastructure, digital services, and cybersecurity.', departments: [] },
          { id: 'mayor', name: 'Mayor\'s Office & City Council', amount: 290_000_000, color: '#B0B9CA', icon: '🏢', description: 'Executive office, 50 aldermanic offices, and legislative operations.', departments: [] },
          { id: 'hr', name: 'Human Resources', amount: 400_000_000, color: '#C3C8D7', icon: '👥', description: 'City workforce management, benefits administration, and labor relations.', departments: [] },
        ],
      },
      {
        id: 'debt-pension',
        name: 'Debt & Pension Obligations',
        amount: 3_890_000_000,
        color: '#B2BEC3',
        icon: '📉',
        description: 'Bond debt service and pension contributions — 23.2% of total budget, Chicago\'s largest structural fiscal challenge.',
        departments: [
          { id: 'bond-service', name: 'Bond & Debt Service', amount: 1_890_000_000, color: '#B2BEC3', icon: '🏦', description: 'Principal and interest payments on outstanding city bonds.', departments: [] },
          { id: 'pension', name: 'Pension Contributions', amount: 2_000_000_000, color: '#C8D0D4', icon: '👴', description: 'Required contributions to four city employee pension funds.', departments: [] },
        ],
      },
    ],
  },
  {
    year: 2023,
    city: 'Chicago',
    state: 'IL',
    population: 2_696_555,
    totalBudget: 15_890_000_000,
    source: 'Chicago OMB FY2023 Adopted Budget (approx.)',
    departments: [
      { id: 'public-safety',        name: 'Public Safety',               amount: 3_080_000_000, color: '#FF4757', icon: '🛡️', description: 'Police, fire, and emergency services protecting Chicago\'s residents.', departments: [] },
      { id: 'infrastructure',       name: 'Infrastructure & Transit',     amount: 3_950_000_000, color: '#FFA502', icon: '🏗️', description: 'Roads, water, aviation, and public transit keeping Chicago moving.', departments: [] },
      { id: 'health-human-services',name: 'Health & Human Services',      amount: 1_720_000_000, color: '#A29BFE', icon: '❤️', description: 'Public health, housing, and social support systems for Chicago residents.', departments: [] },
      { id: 'education-culture',    name: 'Education & Culture',          amount: 910_000_000,  color: '#2196F3', icon: '📚', description: 'Libraries, parks, youth programs, and arts enriching Chicago communities.', departments: [] },
      { id: 'economic-development', name: 'Economic Development',         amount: 1_170_000_000, color: '#26de81', icon: '📈', description: 'Planning, tax-increment financing, and workforce investment driving growth.', departments: [] },
      { id: 'administration',       name: 'City Administration',          amount: 1_350_000_000, color: '#778CA3', icon: '🏛️', description: 'Core city operations: finance, legal, technology, and city leadership.', departments: [] },
      { id: 'debt-pension',         name: 'Debt & Pension Obligations',   amount: 3_710_000_000, color: '#B2BEC3', icon: '📉', description: 'Bond debt service and pension contributions.', departments: [] },
    ],
  },
]
```

- [ ] **Step 2: Verify data in browser console**

In `src/App.jsx`, temporarily import and log the data:
```jsx
import { CHICAGO } from './data/chicago'
console.log('FY2024 total:', CHICAGO[0].totalBudget)
console.log('FY2024 depts:', CHICAGO[0].departments.length)
```

Run `npm run dev`, open browser console.
Expected: `FY2024 total: 16770000000` and `FY2024 depts: 7`

Remove the console.log after verifying.

- [ ] **Step 3: Commit**

```bash
git add src/data/chicago.js
git commit -m "feat: add Chicago FY2024 and FY2023 budget data"
```

---

## Task 3: Hooks — useChartWidth + useDrillPath

**Files:**
- Create: `src/hooks/useChartWidth.js`
- Create: `src/hooks/useDrillPath.js`

- [ ] **Step 1: Create useChartWidth**

```js
// src/hooks/useChartWidth.js
import { useState, useEffect } from 'react'

export function useChartWidth(ref) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (!ref.current) return
    setWidth(ref.current.offsetWidth)
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [ref])

  return width
}
```

- [ ] **Step 2: Create useDrillPath**

```js
// src/hooks/useDrillPath.js
import { useState, useEffect, useMemo } from 'react'

function walkPath(departments, path) {
  if (path.length === 0) return { departments }
  const next = departments.find(d => d.id === path[0])
  if (!next) return { departments }
  return walkPath(next.departments, path.slice(1))
}

export function useDrillPath({ curr, onClearSearch, initialPath = [] }) {
  const [drillPath, setDrillPath] = useState(initialPath)

  // URL write-sync on every drillPath change
  useEffect(() => {
    if (!curr) return
    const hash = encodeURIComponent(JSON.stringify({ year: curr.year, path: drillPath }))
    window.history.replaceState(null, '', '#' + hash)
  }, [drillPath, curr])

  const drill = (id) => {
    setDrillPath(prev => [...prev, id])
    onClearSearch()
  }

  const drillTo = (i) => {
    setDrillPath(prev => prev.slice(0, i))
  }

  const node = useMemo(() => {
    if (!curr) return { departments: [] }
    return walkPath(curr.departments, drillPath)
  }, [curr, drillPath])

  const crumbs = useMemo(() => {
    if (!curr) return []
    const result = []
    let depts = curr.departments
    for (const id of drillPath) {
      const dept = depts.find(d => d.id === id)
      if (!dept) break
      result.push({ id: dept.id, name: dept.name })
      depts = dept.departments
    }
    return result
  }, [curr, drillPath])

  return { drillPath, drill, drillTo, node, crumbs }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useChartWidth.js src/hooks/useDrillPath.js
git commit -m "feat: add useChartWidth and useDrillPath hooks"
```

---

## Task 4: App.jsx — State Shell + BreadcrumbBar + CardGrid

**Files:**
- Modify: `src/App.jsx`
- Create: `src/components/BreadcrumbBar.jsx`
- Create: `src/components/CardGrid.jsx`

- [ ] **Step 1: Create BreadcrumbBar**

```jsx
// src/components/BreadcrumbBar.jsx
export default function BreadcrumbBar({ crumbs, cityName, drillTo }) {
  return (
    <nav style={{ padding: '12px 24px', fontSize: 14, color: '#4F617A', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span
        onClick={() => drillTo(0)}
        style={{ cursor: 'pointer', color: '#E8C06A' }}
      >
        {cityName}
      </span>
      {crumbs.map((crumb, i) => (
        <span key={crumb.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: '#2E4170' }}>›</span>
          {i < crumbs.length - 1 ? (
            <span
              onClick={() => drillTo(i + 1)}
              style={{ cursor: 'pointer', color: '#E8C06A' }}
            >
              {crumb.name}
            </span>
          ) : (
            <span style={{ fontWeight: 700, color: '#CBD5E8' }}>{crumb.name}</span>
          )}
        </span>
      ))}
    </nav>
  )
}
```

- [ ] **Step 2: Create CardGrid**

```jsx
// src/components/CardGrid.jsx
import { fmt, pctOf, yoyPct } from '../utils/format'

function resolveColor(dept) {
  return dept.color || '#778CA3'
}

export default function CardGrid({ depts, curr, prev, perCap, yoy, hovered, onHover, onDrill, search }) {
  if (depts.length === 0) {
    return (
      <div style={{ padding: '40px 24px', color: '#4F617A', textAlign: 'center' }}>
        {search ? 'No departments match your search.' : 'No sub-departments.'}
      </div>
    )
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
      gap: 16,
      padding: '0 24px 40px',
    }}>
      {depts.map(dept => {
        const isHovered = hovered === dept.id
        const isDrillable = dept.departments.length > 0
        const prevDept = prev?.departments.find(d => d.id === dept.id)
        const yoyVal = yoy ? yoyPct(dept.amount, prevDept?.amount) : null
        const pct = parseFloat(pctOf(dept.amount, curr.totalBudget))
        const color = resolveColor(dept)

        return (
          <div
            key={dept.id}
            onClick={() => isDrillable && onDrill(dept.id)}
            onMouseEnter={() => onHover(dept.id)}
            onMouseLeave={() => onHover(null)}
            className="fade-up"
            style={{
              background: '#090D1A',
              border: `1px solid ${isHovered ? '#1A2E4A' : '#0F1826'}`,
              borderLeft: `3px solid ${color}`,
              borderRadius: 8,
              padding: '16px 18px',
              cursor: isDrillable ? 'pointer' : 'default',
              transform: isHovered ? 'translateY(-1px)' : 'none',
              boxShadow: isHovered ? '0 4px 20px rgba(0,0,0,.4)' : 'none',
              transition: 'all 140ms',
            }}
          >
            {/* Row 1: icon, name, amount, YoY */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 18 }}>{dept.icon}</span>
                <span style={{ fontWeight: 700, color: '#CBD5E8', fontSize: 15 }}>{dept.name}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <span style={{ fontFamily: 'Space Mono, monospace', fontSize: 14, color: '#CBD5E8' }}>
                  {fmt(dept.amount, perCap, curr.population)}
                </span>
                {yoyVal !== null && (
                  <span style={{
                    fontSize: 11,
                    fontFamily: 'Space Mono, monospace',
                    color: yoyVal >= 0 ? '#34D399' : '#F87171',
                    background: yoyVal >= 0 ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)',
                    padding: '2px 6px',
                    borderRadius: 4,
                  }}>
                    {yoyVal >= 0 ? '↑' : '↓'}{Math.abs(yoyVal).toFixed(1)}%
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            {dept.description && (
              <p style={{ margin: '0 0 10px', fontSize: 13, color: '#4F617A', lineHeight: 1.5 }}>
                {dept.description}
              </p>
            )}

            {/* Progress bar + meta */}
            <div>
              <div style={{ height: 4, background: '#0F1826', borderRadius: 2, overflow: 'hidden', marginBottom: 6 }}>
                <div style={{
                  height: '100%',
                  width: `${pct}%`,
                  background: color,
                  borderRadius: 2,
                  transition: 'width 600ms cubic-bezier(0.16,1,0.3,1)',
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#4F617A' }}>
                <span style={{ fontFamily: 'Space Mono, monospace' }}>{pctOf(dept.amount, curr.totalBudget)} of total</span>
                <span>{dept.departments.length > 0 ? `${dept.departments.length} sub-items` : 'leaf'}</span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 3: Build App.jsx state shell**

```jsx
// src/App.jsx
import { useState, useMemo, useEffect } from 'react'
import { CHICAGO } from './data/chicago'
import { useDrillPath } from './hooks/useDrillPath'
import BreadcrumbBar from './components/BreadcrumbBar'
import CardGrid from './components/CardGrid'

function parseInitialHash(datasets) {
  try {
    const { year, path } = JSON.parse(decodeURIComponent(window.location.hash.slice(1)))
    const idx = datasets.findIndex(d => d.year === year)
    return { yearIdx: idx !== -1 ? idx : 0, path: Array.isArray(path) ? path : [] }
  } catch {
    return { yearIdx: 0, path: [] }
  }
}

const initialHash = parseInitialHash(CHICAGO)

export default function App() {
  const [datasets, setDatasets] = useState(CHICAGO)
  const [yearIdx, setYearIdx]   = useState(initialHash.yearIdx)
  const [perCap, setPerCap]     = useState(false)
  const [yoy, setYoy]           = useState(true)
  const [search, setSearch]     = useState('')
  const [hovered, setHovered]   = useState(null)
  const [importOpen, setImportOpen] = useState(false)

  const curr = useMemo(() => datasets[yearIdx], [datasets, yearIdx])
  const prev = useMemo(() => datasets[yearIdx + 1] ?? null, [datasets, yearIdx])

  const { drillPath, drill, drillTo, node, crumbs } = useDrillPath({
    curr,
    onClearSearch: () => setSearch(''),
    initialPath: initialHash.path,
  })

  const depts = useMemo(() => {
    const kids = node?.departments ?? []
    if (!search) return kids
    const q = search.toLowerCase()
    return kids.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.description || '').toLowerCase().includes(q)
    )
  }, [node, search])

  return (
    <div style={{ minHeight: '100vh', background: '#060A12' }}>
      {/* Placeholder nav */}
      <div style={{ height: 54, background: '#090D1A', borderBottom: '1px solid #0F1826', display: 'flex', alignItems: 'center', padding: '0 24px' }}>
        <span style={{ fontFamily: 'DM Serif Display, serif', color: '#E8C06A', fontSize: 22 }}>CivicLedger</span>
      </div>

      <BreadcrumbBar crumbs={crumbs} cityName={curr?.city} drillTo={drillTo} />

      <CardGrid
        depts={depts}
        curr={curr}
        prev={prev}
        perCap={perCap}
        yoy={yoy}
        hovered={hovered}
        onHover={setHovered}
        onDrill={drill}
        search={search}
      />
    </div>
  )
}
```

- [ ] **Step 4: Verify drill-down works**

```bash
npm run dev
```

Expected:
- 7 Chicago department cards render
- Clicking "Public Safety" card drills in, shows 3 sub-cards (Police, Fire, Emergency)
- BreadcrumbBar shows "Chicago › Public Safety"
- Clicking "Chicago" in breadcrumb returns to root
- URL hash updates on each drill

- [ ] **Step 5: Commit**

```bash
git add src/App.jsx src/components/BreadcrumbBar.jsx src/components/CardGrid.jsx
git commit -m "feat: working drill-down navigation with CardGrid and BreadcrumbBar"
```

---

## Task 5: HeroStats + NavBar

**Files:**
- Create: `src/components/HeroStats.jsx`
- Create: `src/components/NavBar.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create HeroStats**

```jsx
// src/components/HeroStats.jsx
import { fmt, pctOf, yoyPct } from '../utils/format'

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: '#090D1A',
      border: '1px solid #0F1826',
      borderRadius: 8,
      padding: '16px 20px',
      flex: '1 1 160px',
    }}>
      <div style={{ fontSize: 11, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 22, fontWeight: 700, color: accent || '#CBD5E8' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#4F617A', marginTop: 4 }}>{sub}</div>}
    </div>
  )
}

export default function HeroStats({ curr, prev, yoy, perCap }) {
  const debtDept = curr.departments.find(d => d.id === 'debt-pension')
  const debtPct = debtDept ? pctOf(debtDept.amount, curr.totalBudget) : null
  const totalYoy = yoy ? yoyPct(curr.totalBudget, prev?.totalBudget) : null

  return (
    <div style={{ display: 'flex', gap: 12, padding: '16px 24px', flexWrap: 'wrap' }}>
      <StatCard
        label="Total Budget"
        value={fmt(curr.totalBudget, perCap, curr.population)}
        sub={totalYoy !== null ? (
          <span style={{ color: totalYoy >= 0 ? '#34D399' : '#F87171' }}>
            {totalYoy >= 0 ? '↑' : '↓'}{Math.abs(totalYoy).toFixed(1)}% vs FY{prev?.year}
          </span>
        ) : null}
      />
      <StatCard
        label="Per Resident"
        value={fmt(curr.totalBudget, true, curr.population)}
        sub={`Population: ${curr.population.toLocaleString()}`}
      />
      <StatCard
        label="Top Departments"
        value={curr.departments.length}
        sub="categories"
      />
      <StatCard
        label="Fiscal Year"
        value={`FY${curr.year}`}
        sub={`${curr.city}, ${curr.state}`}
      />
      <StatCard
        label="Debt & Pension"
        value={debtPct ?? '—'}
        sub={debtPct ? 'of total budget' : 'not found in data'}
        accent={debtPct ? '#F87171' : undefined}
      />
    </div>
  )
}
```

- [ ] **Step 2: Create NavBar**

```jsx
// src/components/NavBar.jsx
import { useState } from 'react'

function PillToggle({ label, active, onToggle }) {
  return (
    <button
      onClick={onToggle}
      style={{
        padding: '5px 12px',
        borderRadius: 20,
        border: `1px solid ${active ? '#E8C06A' : '#0F1826'}`,
        background: active ? 'rgba(232,192,106,0.12)' : 'transparent',
        color: active ? '#E8C06A' : '#4F617A',
        fontSize: 12,
        cursor: 'pointer',
        transition: 'all 140ms',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </button>
  )
}

export default function NavBar({ datasets, yearIdx, setYearIdx, search, onSearch, perCap, setPerCap, yoy, setYoy, onShare, onImport }) {
  const [copied, setCopied] = useState(false)

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
    onShare?.()
  }

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      height: 54,
      background: 'rgba(9,13,26,0.85)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid #0F1826',
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      gap: 12,
    }}>
      {/* Logo */}
      <span style={{ fontFamily: 'DM Serif Display, serif', color: '#E8C06A', fontSize: 20, marginRight: 8, flexShrink: 0 }}>
        CivicLedger
      </span>

      {/* Year toggles */}
      <div style={{ display: 'flex', gap: 4 }}>
        {datasets.map((ds, i) => (
          <button
            key={ds.year}
            onClick={() => setYearIdx(i)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: 'none',
              background: yearIdx === i ? '#E8C06A' : 'transparent',
              color: yearIdx === i ? '#060A12' : '#4F617A',
              fontFamily: 'Space Mono, monospace',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 140ms',
            }}
          >
            FY{ds.year}
          </button>
        ))}
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={e => onSearch(e.target.value)}
        placeholder="Search departments…"
        style={{
          flex: 1,
          minWidth: 0,
          maxWidth: 240,
          padding: '6px 12px',
          background: '#060A12',
          border: '1px solid #0F1826',
          borderRadius: 6,
          color: '#CBD5E8',
          fontSize: 13,
          outline: 'none',
          fontFamily: 'Mulish, sans-serif',
        }}
      />

      {/* Pill toggles */}
      <PillToggle label="Per Resident" active={perCap} onToggle={() => setPerCap(v => !v)} />
      <PillToggle label="YoY Compare" active={yoy}    onToggle={() => setYoy(v => !v)} />

      {/* Share */}
      <button
        onClick={handleShare}
        style={{
          padding: '5px 12px',
          borderRadius: 6,
          border: '1px solid #0F1826',
          background: 'transparent',
          color: copied ? '#34D399' : '#4F617A',
          fontSize: 12,
          cursor: 'pointer',
          transition: 'all 140ms',
          whiteSpace: 'nowrap',
        }}
      >
        {copied ? 'Copied!' : 'Share'}
      </button>

      {/* Import */}
      <button
        onClick={onImport}
        style={{
          padding: '5px 14px',
          borderRadius: 6,
          border: 'none',
          background: '#E8C06A',
          color: '#060A12',
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        Import Data
      </button>
    </nav>
  )
}
```

- [ ] **Step 3: Wire HeroStats and NavBar into App.jsx**

Replace the placeholder nav div and add HeroStats. Full updated App.jsx:

```jsx
// src/App.jsx
import { useState, useMemo } from 'react'
import { CHICAGO } from './data/chicago'
import { useDrillPath } from './hooks/useDrillPath'
import NavBar from './components/NavBar'
import HeroStats from './components/HeroStats'
import BreadcrumbBar from './components/BreadcrumbBar'
import CardGrid from './components/CardGrid'

function parseInitialHash(datasets) {
  try {
    const { year, path } = JSON.parse(decodeURIComponent(window.location.hash.slice(1)))
    const idx = datasets.findIndex(d => d.year === year)
    return { yearIdx: idx !== -1 ? idx : 0, path: Array.isArray(path) ? path : [] }
  } catch {
    return { yearIdx: 0, path: [] }
  }
}

const initialHash = parseInitialHash(CHICAGO)

export default function App() {
  const [datasets, setDatasets] = useState(CHICAGO)
  const [yearIdx, setYearIdx]   = useState(initialHash.yearIdx)
  const [perCap, setPerCap]     = useState(false)
  const [yoy, setYoy]           = useState(true)
  const [search, setSearch]     = useState('')
  const [hovered, setHovered]   = useState(null)
  const [importOpen, setImportOpen] = useState(false)

  const curr = useMemo(() => datasets[yearIdx], [datasets, yearIdx])
  const prev = useMemo(() => datasets[yearIdx + 1] ?? null, [datasets, yearIdx])

  const { drillPath, drill, drillTo, node, crumbs } = useDrillPath({
    curr,
    onClearSearch: () => setSearch(''),
    initialPath: initialHash.path,
  })

  const depts = useMemo(() => {
    const kids = node?.departments ?? []
    if (!search) return kids
    const q = search.toLowerCase()
    return kids.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.description || '').toLowerCase().includes(q)
    )
  }, [node, search])

  return (
    <div style={{ minHeight: '100vh', background: '#060A12' }}>
      <NavBar
        datasets={datasets}
        yearIdx={yearIdx}
        setYearIdx={setYearIdx}
        search={search}
        onSearch={setSearch}
        perCap={perCap}
        setPerCap={setPerCap}
        yoy={yoy}
        setYoy={setYoy}
        onImport={() => setImportOpen(true)}
      />

      <div style={{ maxWidth: 1400, margin: '0 auto', paddingTop: 16 }}>
        <HeroStats curr={curr} prev={prev} yoy={yoy} perCap={perCap} />
        <BreadcrumbBar crumbs={crumbs} cityName={curr?.city} drillTo={drillTo} />
        <CardGrid
          depts={depts}
          curr={curr}
          prev={prev}
          perCap={perCap}
          yoy={yoy}
          hovered={hovered}
          onHover={setHovered}
          onDrill={drill}
          search={search}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Verify all controls work**

```bash
npm run dev
```

Expected:
- NavBar shows CivicLedger logo, FY2024/FY2023 buttons, search, pill toggles, Share, Import Data
- Switching FY2023 ↔ FY2024 updates HeroStats totals
- YoY badges appear on cards when "YoY Compare" is on (default)
- "Per Resident" toggle changes all amounts to $/res format
- Typing in search filters cards at current level
- Share button shows "Copied!" for ~2 seconds

- [ ] **Step 5: Commit**

```bash
git add src/components/HeroStats.jsx src/components/NavBar.jsx src/App.jsx
git commit -m "feat: add HeroStats and NavBar with all controls wired"
```

---

## Task 6: BudgetFlow — Custom SVG Visualization

**Files:**
- Create: `src/components/BudgetFlow.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create BudgetFlow.jsx**

```jsx
// src/components/BudgetFlow.jsx
import { useRef, useState } from 'react'
import { useChartWidth } from '../hooks/useChartWidth'
import { fmt, pctOf } from '../utils/format'

function resolveColor(dept) {
  return dept.color || '#778CA3'
}

export default function BudgetFlow({ allDepts, visibleDepts, curr, perCap, hovered, onHover, onDrill }) {
  const containerRef = useRef(null)
  const width = useChartWidth(containerRef)
  const height = Math.max(240, Math.min(520, allDepts.length * 60))

  const totalAmount = allDepts.reduce((sum, d) => sum + d.amount, 0)

  // Build layout: y position and block height for each dept
  let yOffset = 0
  const layout = allDepts.map(dept => {
    const blockH = (dept.amount / totalAmount) * height
    const y = yOffset
    yOffset += blockH
    return { dept, y, blockH }
  })

  const [tooltip, setTooltip] = useState(null)

  if (!width) return <div ref={containerRef} style={{ height, width: '100%' }} />

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>
      <svg width={width} height={height} style={{ display: 'block' }}>
        {layout.map(({ dept, y, blockH }) => {
          const isVisible = visibleDepts.some(d => d.id === dept.id)
          const isHovered = hovered === dept.id
          const isDrillable = dept.departments.length > 0
          const color = resolveColor(dept)
          const opacity = visibleDepts.length === allDepts.length ? 1 : (isVisible ? 1 : 0.25)

          return (
            <g key={dept.id}>
              {/* Main block */}
              <rect
                x={0}
                y={y}
                width={width}
                height={Math.max(blockH - 1, 1)}
                fill={color}
                fillOpacity={isHovered ? 0.25 : 0.15}
                style={{ transition: 'fill-opacity 140ms', cursor: isDrillable ? 'pointer' : 'default', opacity }}
                onClick={() => isDrillable && onDrill(dept.id)}
                onMouseEnter={() => { onHover(dept.id); setTooltip(dept.id) }}
                onMouseLeave={() => { onHover(null); setTooltip(null) }}
              />
              {/* Left accent stripe */}
              <rect
                x={0}
                y={y}
                width={3}
                height={Math.max(blockH - 1, 1)}
                fill={color}
                style={{ opacity, pointerEvents: 'none' }}
              />
              {/* Label — only if block is tall enough */}
              {blockH >= 40 && (
                <>
                  <text
                    x={16}
                    y={y + blockH / 2 - 7}
                    fill="#CBD5E8"
                    fontSize={13}
                    fontFamily="Mulish, sans-serif"
                    fontWeight={600}
                    style={{ pointerEvents: 'none', opacity }}
                  >
                    {dept.icon} {dept.name}
                  </text>
                  <text
                    x={16}
                    y={y + blockH / 2 + 11}
                    fill="#4F617A"
                    fontSize={12}
                    fontFamily="Space Mono, monospace"
                    style={{ pointerEvents: 'none', opacity }}
                  >
                    {fmt(dept.amount, perCap, curr.population)} · {pctOf(dept.amount, curr.totalBudget)}
                  </text>
                </>
              )}
              {/* Divider line */}
              <line
                x1={0} y1={y + Math.max(blockH - 1, 1)}
                x2={width} y2={y + Math.max(blockH - 1, 1)}
                stroke="#060A12"
                strokeWidth={2}
                style={{ pointerEvents: 'none' }}
              />
            </g>
          )
        })}
      </svg>

      {/* Tooltip */}
      {tooltip && (() => {
        const item = layout.find(l => l.dept.id === tooltip)
        if (!item) return null
        const { dept, y, blockH } = item
        const isDrillable = dept.departments.length > 0
        return (
          <div style={{
            position: 'absolute',
            left: 24,
            top: Math.min(y + blockH / 2 - 40, height - 100),
            background: '#090D1A',
            border: '1px solid #1A2E4A',
            borderRadius: 8,
            padding: '10px 14px',
            pointerEvents: 'none',
            zIndex: 10,
            minWidth: 200,
          }}>
            <div style={{ fontWeight: 700, color: '#CBD5E8', marginBottom: 4 }}>{dept.icon} {dept.name}</div>
            <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 13, color: '#E8C06A' }}>
              {fmt(dept.amount, perCap, curr.population)}
            </div>
            <div style={{ fontSize: 12, color: '#4F617A', marginTop: 2 }}>
              {pctOf(dept.amount, curr.totalBudget)} of total budget
            </div>
            {isDrillable && (
              <div style={{ fontSize: 11, color: '#2E4170', marginTop: 6 }}>Click to drill down ›</div>
            )}
          </div>
        )
      })()}
    </div>
  )
}
```

- [ ] **Step 2: Add BudgetFlow to App.jsx**

Add the import and insert BudgetFlow between HeroStats and BreadcrumbBar:

```jsx
import BudgetFlow from './components/BudgetFlow'
```

In the JSX, after `<HeroStats ... />` and before `<BreadcrumbBar ... />`:

```jsx
<div style={{ margin: '0 0 8px', borderRadius: 8, overflow: 'hidden', border: '1px solid #0F1826', background: '#090D1A' }}>
  <BudgetFlow
    allDepts={node?.departments ?? []}
    visibleDepts={depts}
    curr={curr}
    perCap={perCap}
    hovered={hovered}
    onHover={setHovered}
    onDrill={drill}
  />
</div>
```

Note: `allDepts` uses the unfiltered node departments (for stable height), `visibleDepts` uses filtered `depts` (for dimming non-matching blocks during search).

- [ ] **Step 3: Verify visualization**

```bash
npm run dev
```

Expected:
- 7 stacked colored blocks render at root level
- Hovering a block shows tooltip and highlights matching card
- Hovering a card highlights the matching block
- Clicking a drillable block drills in (same as clicking a card)
- Search dims non-matching blocks but doesn't change chart height
- Per-capita toggle updates amounts in tooltip and labels

- [ ] **Step 4: Commit**

```bash
git add src/components/BudgetFlow.jsx src/App.jsx
git commit -m "feat: add custom SVG BudgetFlow visualization with hover sync"
```

---

## Task 7: ImportModal

**Files:**
- Create: `src/components/ImportModal.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create ImportModal**

```jsx
// src/components/ImportModal.jsx
import { useState } from 'react'

const SCHEMA_HINT = `[
  {
    "year": 2024,
    "city": "Houston",
    "state": "TX",
    "population": 2400000,
    "totalBudget": 7000000000,
    "source": "City of Houston FY2024 Budget",
    "departments": [
      {
        "id": "public-safety",
        "name": "Public Safety",
        "amount": 2100000000,
        "color": "#FF4757",
        "icon": "🛡️",
        "description": "Police and fire services.",
        "departments": []
      }
    ]
  }
]`

export default function ImportModal({ open, onClose, onImport }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  if (!open) return null

  const handleImport = () => {
    setError('')
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      setError('Invalid JSON — check for missing commas or brackets.')
      return
    }
    if (!Array.isArray(parsed)) parsed = [parsed]
    const valid = parsed.some(d => Array.isArray(d.departments) && d.departments.length > 0)
    if (!valid) {
      setError('At least one dataset must have a non-empty departments array.')
      return
    }
    const sorted = [...parsed].sort((a, b) => b.year - a.year)
    onImport(sorted)
    setText('')
    setError('')
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(6,10,18,0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#090D1A',
          border: '1px solid #1A2E4A',
          borderRadius: 12,
          padding: 32,
          width: '100%',
          maxWidth: 640,
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        <h2 style={{ fontFamily: 'DM Serif Display, serif', color: '#CBD5E8', margin: '0 0 8px', fontSize: 24 }}>
          Import City Data
        </h2>
        <p style={{ color: '#4F617A', fontSize: 14, margin: '0 0 20px', lineHeight: 1.6 }}>
          Paste a JSON array of city budget datasets. Each entry must have <code style={{ color: '#E8C06A' }}>year</code>, <code style={{ color: '#E8C06A' }}>city</code>, <code style={{ color: '#E8C06A' }}>totalBudget</code>, and <code style={{ color: '#E8C06A' }}>departments</code>.
          The <code style={{ color: '#E8C06A' }}>id</code> field on each department is used to match years for YoY comparison — keep IDs consistent across years.
        </p>

        <details style={{ marginBottom: 16 }}>
          <summary style={{ color: '#E8C06A', cursor: 'pointer', fontSize: 13 }}>Show schema template</summary>
          <pre style={{ background: '#060A12', border: '1px solid #0F1826', borderRadius: 6, padding: 12, fontSize: 11, color: '#4F617A', overflow: 'auto', marginTop: 8 }}>
            {SCHEMA_HINT}
          </pre>
        </details>

        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Paste JSON here…"
          style={{
            width: '100%',
            height: 200,
            background: '#060A12',
            border: `1px solid ${error ? '#F87171' : '#0F1826'}`,
            borderRadius: 6,
            color: '#CBD5E8',
            fontFamily: 'Space Mono, monospace',
            fontSize: 12,
            padding: 12,
            outline: 'none',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />

        {error && (
          <div style={{ color: '#F87171', fontSize: 13, margin: '8px 0' }}>{error}</div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{ padding: '8px 18px', borderRadius: 6, border: '1px solid #0F1826', background: 'transparent', color: '#4F617A', cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            style={{ padding: '8px 18px', borderRadius: 6, border: 'none', background: '#E8C06A', color: '#060A12', fontWeight: 700, cursor: 'pointer' }}
          >
            Import
          </button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Wire ImportModal into App.jsx**

Add import:
```jsx
import ImportModal from './components/ImportModal'
```

Add the handler and modal to App.jsx. Before the closing `</div>` of the root element, add:

```jsx
<ImportModal
  open={importOpen}
  onClose={() => setImportOpen(false)}
  onImport={(sorted) => {
    setDatasets(sorted)
    setYearIdx(0)
    drillTo(0)
    setSearch('')
    setImportOpen(false)
  }}
/>
```

- [ ] **Step 3: Verify import flow**

```bash
npm run dev
```

Click "Import Data". Expected:
- Modal opens with schema docs
- Pasting invalid JSON shows error message
- Pasting the Houston example from the schema hint successfully loads Houston data
- Cards update to show Houston departments
- FY year button updates
- Closing modal without importing leaves Chicago data intact

- [ ] **Step 4: Commit**

```bash
git add src/components/ImportModal.jsx src/App.jsx
git commit -m "feat: add JSON import modal with validation"
```

---

## Task 8: Polish Pass

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/components/BudgetFlow.jsx`
- Modify: `src/components/CardGrid.jsx`

- [ ] **Step 1: Add section heading above BudgetFlow**

In App.jsx, above the BudgetFlow wrapper div, add:

```jsx
<div style={{ padding: '8px 24px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
  <h2 style={{ fontFamily: 'DM Serif Display, serif', color: '#CBD5E8', fontSize: 18, margin: 0 }}>
    {crumbs.length > 0 ? crumbs[crumbs.length - 1].name : `${curr?.city} FY${curr?.year} Budget`}
  </h2>
  <span style={{ fontFamily: 'Space Mono, monospace', fontSize: 11, color: '#2E4170' }}>{curr?.source}</span>
</div>
```

- [ ] **Step 2: Add responsive padding for small screens**

In App.jsx root container, change:
```jsx
<div style={{ maxWidth: 1400, margin: '0 auto', paddingTop: 16 }}>
```
to:
```jsx
<div style={{ maxWidth: 1400, margin: '0 auto', paddingTop: 16, paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
```

In CardGrid, change grid columns:
```jsx
gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
```

- [ ] **Step 3: Add BudgetFlow fade animation on drill**

In BudgetFlow, add a key prop that changes on drill to trigger re-mount animation:

The parent App.jsx should pass `drillPath.join('/')` as a `key` to the BudgetFlow wrapper:
```jsx
<div key={drillPath.join('/')} style={{ ... }} className="fade-up">
  <BudgetFlow ... />
</div>
```

Same for CardGrid wrapper:
```jsx
<div key={drillPath.join('/') + search} className="fade-up">
  <CardGrid ... />
</div>
```

- [ ] **Step 4: Handle NavBar overflow on small screens**

In NavBar, add `overflow: 'auto'` and `gap: 8` to the nav element, and make the search input have `display: 'none'` on very small screens via a media query. Since we're using inline styles, add a media breakpoint by checking `window.innerWidth` or simply add a CSS class.

Add to `src/index.css`:
```css
@media (max-width: 600px) {
  .nav-search { display: none !important; }
  .nav-pills  { display: none !important; }
}
```

Add `className="nav-search"` to the search input in NavBar. Wrap the two `PillToggle` elements in a new `<div className="nav-pills" style={{ display: 'flex', gap: 4 }}>` so the CSS rule can target them together.

- [ ] **Step 5: End-to-end validation checklist**

```bash
npm run dev
```

Verify each item:
- [ ] App loads with Chicago FY2024 data — 7 BudgetFlow blocks, 7 cards
- [ ] Clicking a block or card drills in — Sankey + cards update, breadcrumb updates, URL hash changes
- [ ] Clicking city name in breadcrumb returns to root
- [ ] FY2023 button switches year — YoY badges update
- [ ] "Per Resident" toggle changes all amounts to $/res format everywhere
- [ ] "YoY Compare" toggle shows/hides badges on cards and HeroStats
- [ ] Typing in search filters cards; non-matching BudgetFlow blocks dim; chart height stays constant
- [ ] Clearing search shows all cards again
- [ ] Share button copies URL with hash to clipboard, shows "Copied!"
- [ ] Opening a copied URL restores the same year and drill depth
- [ ] Import modal opens, rejects invalid JSON with error message, accepts valid JSON and switches city
- [ ] At 600px width: search and pills hidden, cards reflow to single column
- [ ] Debt & Pension hero stat shows red percentage

- [ ] **Step 6: Run tests one final time**

```bash
npm run test
```

Expected: All tests PASS.

- [ ] **Step 7: Final commit**

```bash
git add -A
git commit -m "feat: polish pass — animations, responsive, section headings, end-to-end verified"
```

---

## Validation

After all tasks complete, run `npm run dev` and manually verify the full checklist in Task 8 Step 5. Run `npm run test` to confirm all unit tests pass.
