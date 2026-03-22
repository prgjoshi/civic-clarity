// src/App.jsx
import { useState, useMemo } from 'react'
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
  const [datasets, setDatasets] = useState(CHICAGO) // setDatasets used in Task 7: ImportModal
  const [yearIdx, setYearIdx]   = useState(initialHash.yearIdx)
  const [perCap, setPerCap]     = useState(false)
  const [yoy, setYoy]           = useState(true)
  const [search, setSearch]     = useState('')
  const [hovered, setHovered]   = useState(null)
  const [importOpen, setImportOpen] = useState(false) // wired in Task 7: ImportModal

  const curr = useMemo(() => datasets[yearIdx], [datasets, yearIdx])
  const prev = useMemo(() => datasets[yearIdx + 1] ?? null, [datasets, yearIdx])

  const { drillPath, drill, drillTo, node, crumbs } = useDrillPath({
    curr,
    onClearSearch: () => { setSearch(''); setHovered(null) },
    initialPath: initialHash.path,
  })

  // Resolve prev dataset to same drill depth for sub-department YoY
  function walkDepts(departments, path) {
    if (!departments || path.length === 0) return { departments: departments ?? [] }
    const next = departments.find(d => d.id === path[0])
    if (!next) return { departments: departments ?? [] }
    return walkDepts(next.departments ?? [], path.slice(1))
  }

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
      {/* Placeholder nav — replaced in Task 5 */}
      <div style={{ height: 54, background: '#090D1A', borderBottom: '1px solid #0F1826', display: 'flex', alignItems: 'center', padding: '0 24px' }}>
        <span style={{ fontFamily: 'DM Serif Display, serif', color: '#E8C06A', fontSize: 22 }}>CivicLedger</span>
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
  )
}
