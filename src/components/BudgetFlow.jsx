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
  const [tooltip, setTooltip] = useState(null)
  const height = Math.max(240, Math.min(520, allDepts.length * 60))

  const totalAmount = allDepts.reduce((sum, d) => sum + d.amount, 0)

  // Build layout: y position and block height for each dept
  const layout = allDepts.reduce((acc, dept) => {
    const blockH = totalAmount ? (dept.amount / totalAmount) * height : 0
    const y = acc.length > 0 ? acc[acc.length - 1].y + acc[acc.length - 1].blockH : 0
    return [...acc, { dept, y, blockH }]
  }, [])

  if (!width) return <div ref={containerRef} style={{ height, width: '100%' }} />
  if (!totalAmount) return <div ref={containerRef} style={{ height, width: '100%' }} />

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>
      <svg width={width} height={height} style={{ display: 'block' }} aria-hidden="true">
        {layout.map(({ dept, y, blockH }) => {
          const isVisible = visibleDepts.some(d => d.id === dept.id)
          const isHovered = hovered === dept.id
          const isDrillable = (dept.departments?.length ?? 0) > 0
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
                fillOpacity={isHovered ? 0.55 : 0.15}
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
                style={{ pointerEvents: 'none' }}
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
        const isDrillable = (dept.departments?.length ?? 0) > 0
        return (
          <div style={{
            position: 'absolute',
            left: 24,
            top: Math.max(0, Math.min(y + blockH / 2 - 40, height - 100)),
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
              <div style={{ fontSize: 11, color: '#778CA3', marginTop: 6 }}>Click to drill down ›</div>
            )}
          </div>
        )
      })()}
    </div>
  )
}
