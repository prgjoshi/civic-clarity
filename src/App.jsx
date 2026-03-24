// src/App.jsx
import { useState, useMemo } from 'react'
import { CITIES } from './data/index'
import { useDrillPath } from './hooks/useDrillPath'
import BreadcrumbBar from './components/BreadcrumbBar'
import BudgetTable from './components/BudgetTable'
import BudgetFlow from './components/BudgetFlow'
import Sidebar from './components/Sidebar'
import HeroStats from './components/HeroStats'
import ImportModal from './components/ImportModal'

function parseInitialHash(datasets) {
  try {
    const { year, path } = JSON.parse(decodeURIComponent(window.location.hash.slice(1)))
    const idx = datasets.findIndex(d => d.year === year)
    return { yearIdx: idx !== -1 ? idx : 0, path: Array.isArray(path) ? path : [] }
  } catch {
    return { yearIdx: 0, path: [] }
  }
}

const initialHash = parseInitialHash(CITIES[0].datasets)

export default function App() {
  const [cityId, setCityId]     = useState('chicago')
  const [datasets, setDatasets] = useState(() => CITIES[0].datasets)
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
    onClearSearch: () => { setSearch('') },
    initialPath: initialHash.path,
  })

  const handleSetYearIdx = (idx) => {
    setYearIdx(idx)
    drillTo(0)
  }

  const handleCityChange = (id) => {
    const city = CITIES.find(c => c.id === id)
    if (!city) return
    setCityId(id)
    setDatasets(city.datasets)
    setYearIdx(0)
    drillTo(0)
    setSearch('')
  }

  // Parent info for Sankey left-side label
  const parentInfo = useMemo(() => {
    if (!curr) return null
    if (drillPath.length === 0) {
      return { name: `${curr.city} FY${curr.year}`, amount: curr.totalBudget, color: '#2E4170' }
    }
    let depts = curr.departments
    let dept = null
    for (const id of drillPath) {
      dept = depts.find(d => d.id === id) ?? null
      if (!dept) break
      depts = dept.departments ?? []
    }
    return dept ? { name: dept.name, amount: dept.amount, color: dept.color } : null
  }, [curr, drillPath])

  // All departments at current drill level
  const allDepts = useMemo(() => node?.departments ?? [], [node])

  // Filtered by search (applied to both Sankey and table)
  const visibleDepts = useMemo(() => {
    if (!search) return allDepts
    const q = search.toLowerCase()
    return allDepts.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.description || '').toLowerCase().includes(q)
    )
  }, [allDepts, search])

  // Previous year's node at same drill depth, for YoY in table
  const prevDepts = useMemo(() => {
    if (!prev) return null
    let depts = prev.departments
    for (const id of drillPath) {
      const match = depts.find(d => d.id === id)
      if (!match) return null
      depts = match.departments ?? []
    }
    return { departments: depts, totalBudget: prev.totalBudget }
  }, [prev, drillPath])

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#060A12' }}>
      <Sidebar
        cities={CITIES}
        cityId={cityId}
        onCityChange={handleCityChange}
        datasets={datasets}
        yearIdx={yearIdx}
        setYearIdx={handleSetYearIdx}
        search={search}
        onSearch={setSearch}
        perCap={perCap}
        setPerCap={setPerCap}
        yoy={yoy}
        setYoy={setYoy}
        onImport={() => setImportOpen(true)}
      />

      <main style={{
        flex: 1,
        minWidth: 0,
        overflowY: 'auto',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}>
        <HeroStats curr={curr} prev={prev} yoy={yoy} perCap={perCap} />

        {/* Section heading + breadcrumb */}
        <div style={{ padding: '4px 24px 8px' }}>
          <h2 style={{ fontFamily: 'DM Serif Display, serif', color: '#CBD5E8', fontSize: 18, margin: '0 0 8px' }}>
            {crumbs.length > 0 ? crumbs[crumbs.length - 1].name : `${curr?.city} FY${curr?.year} Budget`}
          </h2>
          <BreadcrumbBar crumbs={crumbs} cityName={curr?.city} drillTo={drillTo} />
        </div>

        {/* Sankey — always visible, primary visualization */}
        <div
          key={drillPath.join('/')}
          className="fade-up"
          style={{
            margin: '0 24px 16px',
            borderRadius: 8,
            overflow: 'hidden',
            border: '1px solid #0F1826',
            background: '#090D1A',
          }}
        >
          <BudgetFlow
            allDepts={allDepts}
            visibleDepts={visibleDepts}
            curr={curr}
            perCap={perCap}
            hovered={hovered}
            onHover={setHovered}
            onDrill={drill}
            parentInfo={parentInfo}
            drillPath={drillPath}
            onDrillUp={() => drillTo(drillPath.length - 1)}
          />
        </div>

        {/* Budget table — supplementary breakdown below the Sankey */}
        <div key={drillPath.join('/') + '|' + search} className="fade-up">
          <BudgetTable
            depts={visibleDepts}
            allDepts={allDepts}
            curr={curr}
            prev={prevDepts}
            perCap={perCap}
            yoy={yoy}
            search={search}
            hovered={hovered}
            onHover={setHovered}
            onDrill={drill}
          />
        </div>
      </main>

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
    </div>
  )
}
