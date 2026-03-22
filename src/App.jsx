// src/App.jsx
import { useState, useMemo } from 'react'
import { CHICAGO } from './data/chicago'
import { useDrillPath } from './hooks/useDrillPath'
import BreadcrumbBar from './components/BreadcrumbBar'
import CardGrid from './components/CardGrid'
import NavBar from './components/NavBar'
import HeroStats from './components/HeroStats'
import BudgetFlow from './components/BudgetFlow'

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
  // eslint-disable-next-line no-unused-vars
  const [datasets, setDatasets] = useState(CHICAGO) // setDatasets wired in Task 7: ImportModal
  const [yearIdx, setYearIdx]   = useState(initialHash.yearIdx)
  const [perCap, setPerCap]     = useState(false)
  const [yoy, setYoy]           = useState(true)
  const [search, setSearch]     = useState('')
  const [hovered, setHovered]   = useState(null)
  // eslint-disable-next-line no-unused-vars
  const [importOpen, setImportOpen] = useState(false) // wired in Task 7: ImportModal

  const curr = useMemo(() => datasets[yearIdx], [datasets, yearIdx])
  const prev = useMemo(() => datasets[yearIdx + 1] ?? null, [datasets, yearIdx])

  const { drillPath, drill, drillTo, node, crumbs } = useDrillPath({
    curr,
    onClearSearch: () => { setSearch(''); setHovered(null) },
    initialPath: initialHash.path,
  })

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
        <BreadcrumbBar crumbs={crumbs} cityName={curr?.city} drillTo={drillTo} />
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
  )
}
