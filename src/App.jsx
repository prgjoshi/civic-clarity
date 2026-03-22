// src/App.jsx
import { useState, useMemo } from 'react'
import { CHICAGO } from './data/chicago'
import { useDrillPath } from './hooks/useDrillPath'
import BreadcrumbBar from './components/BreadcrumbBar'
import CardGrid from './components/CardGrid'
import NavBar from './components/NavBar'
import HeroStats from './components/HeroStats'
import BudgetFlow from './components/BudgetFlow'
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

const initialHash = parseInitialHash(CHICAGO)

function walkDepts(departments, path) {
  if (!departments || path.length === 0) return { departments: departments ?? [] }
  const next = departments.find(d => d.id === path[0])
  if (!next) return { departments: departments ?? [] }
  return walkDepts(next.departments ?? [], path.slice(1))
}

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
    onClearSearch: () => { setSearch(''); setHovered(null) },
    initialPath: initialHash.path,
  })

  const handleSetYearIdx = (idx) => {
    setYearIdx(idx)
    drillTo(0)
  }

  // Resolve prev dataset to same drill depth for sub-department YoY
  const prevNode = useMemo(() => {
    if (!prev) return null
    return walkDepts(prev.departments, drillPath)
  }, [prev, drillPath])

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
        setYearIdx={handleSetYearIdx}
        search={search}
        onSearch={setSearch}
        perCap={perCap}
        setPerCap={setPerCap}
        yoy={yoy}
        setYoy={setYoy}
        onImport={() => setImportOpen(true)}
      />

      <div style={{ maxWidth: 1400, margin: '0 auto', paddingTop: 16, paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
        <HeroStats curr={curr} prev={prev} yoy={yoy} perCap={perCap} />
        <div style={{ padding: '8px 24px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 style={{ fontFamily: 'DM Serif Display, serif', color: '#CBD5E8', fontSize: 18, margin: 0 }}>
            {crumbs.length > 0 ? crumbs[crumbs.length - 1].name : `${curr?.city} FY${curr?.year} Budget`}
          </h2>
          <span style={{ fontFamily: 'Space Mono, monospace', fontSize: 11, color: '#2E4170' }}>{curr?.source}</span>
        </div>
        <div key={drillPath.join('/')} className="fade-up" style={{ margin: '0 0 8px', borderRadius: 8, overflow: 'hidden', border: '1px solid #0F1826', background: '#090D1A' }}>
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
        <BreadcrumbBar crumbs={crumbs} cityName={curr?.city} drillTo={drillTo} />
        <div key={drillPath.join('/') + '|' + search} className="fade-up">
          <CardGrid
            depts={depts}
            curr={curr}
            prev={prevNode}
            perCap={perCap}
            yoy={yoy}
            hovered={hovered}
            onHover={setHovered}
            onDrill={drill}
            search={search}
          />
        </div>
      </div>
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
