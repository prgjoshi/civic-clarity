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
