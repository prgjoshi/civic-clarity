// src/components/BudgetFlow.jsx
import { useRef, useState } from 'react'
import { useChartWidth } from '../hooks/useChartWidth'
import { fmt, pctOf, deptColor } from '../utils/format'

export default function BudgetFlow({
  allDepts, visibleDepts, curr, perCap,
  hovered, onHover, onDrill,
  parentInfo, drillPath, onDrillUp,
}) {
  const containerRef = useRef(null)
  const width = useChartWidth(containerRef)
  const [tooltip, setTooltip] = useState(null)

  const height = Math.max(280, Math.min(560, allDepts.length * 64))
  const totalAmount = allDepts.reduce((sum, d) => sum + d.amount, 0)

  // ── Dual y-coordinate layout ───────────────────────────────────────────────
  // Source side: no gaps (ribbons span the full height flush)
  // Target side: GAP px between each rect
  const GAP = 3
  const totalGapH = GAP * Math.max(0, allDepts.length - 1)
  const drawH = height - totalGapH

  const layout = allDepts.reduce((acc, dept) => {
    const frac      = totalAmount ? dept.amount / totalAmount : 0
    const srcBlockH = frac * height   // source slice (no gaps)
    const tgtBlockH = frac * drawH    // target rect  (gap-adjusted)
    const prev      = acc[acc.length - 1]
    const srcY      = prev ? prev.srcY + prev.srcBlockH : 0
    const tgtY      = prev ? prev.tgtY + prev.tgtBlockH + GAP : 0
    return [...acc, { dept, srcY, srcBlockH, tgtY, tgtBlockH }]
  }, [])

  if (!width)       return <div ref={containerRef} style={{ height, width: '100%' }} />
  if (!totalAmount) return <div ref={containerRef} style={{ height, width: '100%' }} />

  // ── Layout constants ───────────────────────────────────────────────────────
  const LABEL_L  = width < 520 ? 90  : 130   // left label zone
  const LABEL_R  = width < 520 ? 120 : 170   // right label zone
  const GAP_NODE = 8                          // gap between label zone and node rect
  const SRC_W    = 12                         // source node width
  const TGT_W    = 12                         // target node width

  const SRC_X = LABEL_L + GAP_NODE
  const TGT_X = width - LABEL_R - GAP_NODE - TGT_W

  const channel = TGT_X - (SRC_X + SRC_W)
  const cpX1    = SRC_X + SRC_W + channel * 0.35  // bezier cp1 (near source)
  const cpX2    = SRC_X + SRC_W + channel * 0.65  // bezier cp2 (near target)

  const canDrillUp = drillPath.length > 0
  const srcColor   = parentInfo?.color ?? '#2E4170'
  const parentAmt  = parentInfo?.amount ?? curr?.totalBudget

  // Tooltip item lookup
  const tooltipItem = tooltip ? layout.find(l => l.dept.id === tooltip) : null
  const TOOLTIP_W   = 220
  const channelMidX = SRC_X + SRC_W + channel / 2

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>

      {/* ── Left label overlay — parent info + back nav ───────────────── */}
      <div style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: LABEL_L,
        height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingRight: 10,
        gap: 4,
        pointerEvents: 'none',
        zIndex: 2,
      }}>
        {canDrillUp && (
          <button
            onClick={onDrillUp}
            style={{
              pointerEvents: 'all',
              background: 'none',
              border: 'none',
              padding: '2px 0',
              cursor: 'pointer',
              color: '#4F617A',
              fontSize: 10,
              fontFamily: 'Mulish, sans-serif',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              textAlign: 'right',
            }}
          >
            ‹ back
          </button>
        )}
        <div style={{
          color: '#CBD5E8',
          fontSize: Math.min(14, Math.max(10, LABEL_L / 10)),
          fontFamily: 'DM Serif Display, serif',
          lineHeight: 1.25,
          textAlign: 'right',
          wordBreak: 'break-word',
        }}>
          {parentInfo?.name ?? ''}
        </div>
        <div style={{
          color: '#E8C06A',
          fontSize: 11,
          fontFamily: 'Space Mono, monospace',
          textAlign: 'right',
        }}>
          {parentInfo ? fmt(parentInfo.amount, perCap, curr?.population) : ''}
        </div>
        <div style={{
          color: '#4F617A',
          fontSize: 10,
          fontFamily: 'Mulish, sans-serif',
          textAlign: 'right',
        }}>
          {allDepts.length} {allDepts.length === 1 ? 'dept' : 'depts'}
        </div>
      </div>

      {/* ── SVG: source node rect + ribbons + target rects ───────────── */}
      <svg width={width} height={height} style={{ display: 'block' }} aria-hidden="true">

        {/* Source node — one full-height rect */}
        <rect
          x={SRC_X} y={0}
          width={SRC_W} height={height}
          fill={srcColor}
          fillOpacity={canDrillUp ? 0.75 : 0.45}
          rx={2}
        />

        {/* Ribbons + target rects */}
        {layout.map(({ dept, srcY, srcBlockH, tgtY, tgtBlockH }) => {
          const isVisible   = visibleDepts.some(d => d.id === dept.id)
          const isHovered   = hovered === dept.id
          const isDrillable = (dept.departments?.length ?? 0) > 0
          const color       = deptColor(dept)
          const opacity     = visibleDepts.length === allDepts.length ? 1 : (isVisible ? 1 : 0.18)

          // S-curve ribbon: source side uses srcY/srcBlockH, target side uses tgtY/tgtBlockH
          const srcRight = SRC_X + SRC_W
          const ribbonPath = [
            `M ${srcRight} ${srcY}`,
            `C ${cpX1} ${srcY}, ${cpX2} ${tgtY}, ${TGT_X} ${tgtY}`,
            `L ${TGT_X} ${tgtY + tgtBlockH}`,
            `C ${cpX2} ${tgtY + tgtBlockH}, ${cpX1} ${srcY + srcBlockH}, ${srcRight} ${srcY + srcBlockH}`,
            'Z',
          ].join(' ')

          const handleEnter = () => { onHover(dept.id); setTooltip(dept.id) }
          const handleLeave = () => { onHover(null);    setTooltip(null)    }
          const handleClick = () => isDrillable && onDrill(dept.id)

          return (
            <g key={dept.id} style={{ opacity }}>
              {/* Ribbon */}
              <path
                d={ribbonPath}
                fill={color}
                fillOpacity={isHovered ? 0.45 : 0.18}
                style={{ transition: 'fill-opacity 140ms', cursor: isDrillable ? 'pointer' : 'default' }}
                onClick={handleClick}
                onMouseEnter={handleEnter}
                onMouseLeave={handleLeave}
              />
              {/* Target node rect */}
              <rect
                x={TGT_X} y={tgtY}
                width={TGT_W}
                height={Math.max(tgtBlockH - 1, 1)}
                fill={color}
                fillOpacity={isHovered ? 0.9 : 0.6}
                rx={1}
                style={{ transition: 'fill-opacity 140ms', cursor: isDrillable ? 'pointer' : 'default' }}
                onClick={handleClick}
                onMouseEnter={handleEnter}
                onMouseLeave={handleLeave}
              />
            </g>
          )
        })}
      </svg>

      {/* ── Right label overlays — per dept ──────────────────────────── */}
      <div style={{
        position: 'absolute',
        left: TGT_X + TGT_W + GAP_NODE,
        top: 0,
        width: LABEL_R - GAP_NODE,
        height,
        pointerEvents: 'none',
        zIndex: 2,
      }}>
        {layout.map(({ dept, tgtY, tgtBlockH }) => {
          const isVisible   = visibleDepts.some(d => d.id === dept.id)
          const isDrillable = (dept.departments?.length ?? 0) > 0
          const isHovered   = hovered === dept.id
          const opacity     = visibleDepts.length === allDepts.length ? 1 : (isVisible ? 1 : 0.18)
          const showName    = tgtBlockH >= 28
          const showAmount  = tgtBlockH >= 44

          return (
            <div
              key={dept.id}
              onClick={() => isDrillable && onDrill(dept.id)}
              onMouseEnter={() => { onHover(dept.id); setTooltip(dept.id) }}
              onMouseLeave={() => { onHover(null);    setTooltip(null)    }}
              style={{
                position: 'absolute',
                top: tgtY,
                left: 0,
                width: '100%',
                height: Math.max(tgtBlockH, 1),
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                overflow: 'hidden',
                opacity,
                pointerEvents: 'all',
                cursor: isDrillable ? 'pointer' : 'default',
                transition: 'opacity 140ms',
              }}
            >
              {showName && (
                <div style={{
                  fontSize: 11,
                  fontFamily: 'Mulish, sans-serif',
                  fontWeight: 600,
                  color: isHovered ? '#E8C06A' : '#CBD5E8',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.3,
                  transition: 'color 140ms',
                }}>
                  {dept.icon} {dept.name}
                </div>
              )}
              {showAmount && (
                <div style={{
                  fontSize: 10,
                  fontFamily: 'Space Mono, monospace',
                  color: '#4F617A',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.3,
                }}>
                  {fmt(dept.amount, perCap, curr.population)}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── Tooltip ───────────────────────────────────────────────────── */}
      {tooltipItem && (() => {
        const { dept, tgtY, tgtBlockH } = tooltipItem
        const isDrillable = (dept.departments?.length ?? 0) > 0
        const tooltipLeft = Math.max(
          SRC_X + SRC_W + 4,
          Math.min(TGT_X - TOOLTIP_W - 4, channelMidX - TOOLTIP_W / 2)
        )
        const tooltipTop = Math.max(0, Math.min(tgtY + tgtBlockH / 2 - 50, height - 120))
        return (
          <div style={{
            position: 'absolute',
            left: tooltipLeft,
            top: tooltipTop,
            background: '#090D1A',
            border: '1px solid #1A2E4A',
            borderRadius: 8,
            padding: '10px 14px',
            pointerEvents: 'none',
            zIndex: 10,
            minWidth: TOOLTIP_W,
          }}>
            <div style={{ fontWeight: 700, color: '#CBD5E8', marginBottom: 4 }}>
              {dept.icon} {dept.name}
            </div>
            <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 13, color: '#E8C06A' }}>
              {fmt(dept.amount, perCap, curr.population)}
            </div>
            <div style={{ fontSize: 12, color: '#4F617A', marginTop: 2 }}>
              {pctOf(dept.amount, parentAmt)} of {parentInfo?.name ?? 'total budget'}
            </div>
            {isDrillable && (
              <div style={{ fontSize: 11, color: '#778CA3', marginTop: 6 }}>
                Explore sub-departments ›
              </div>
            )}
          </div>
        )
      })()}
    </div>
  )
}
