import { useState, useEffect, useMemo } from 'react'

function walkPath(departments, path) {
  if (path.length === 0) return { departments }
  const next = departments.find(d => d.id === path[0])
  if (!next) return { departments }
  return walkPath(next.departments ?? [], path.slice(1))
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
      depts = dept.departments ?? []
    }
    return result
  }, [curr, drillPath])

  return { drillPath, drill, drillTo, node, crumbs }
}
