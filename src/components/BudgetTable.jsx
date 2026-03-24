// src/components/BudgetTable.jsx
import { useState } from 'react'
import { fmt, pctOf, yoyPct, deptColor } from '../utils/format'

function YoyBadge({ val }) {
  if (val === null) return null
  return (
    <span style={{
      fontSize: 11,
      fontFamily: 'Space Mono, monospace',
      color: val >= 0 ? '#34D399' : '#F87171',
      background: val >= 0 ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)',
      padding: '2px 6px',
      borderRadius: 4,
      flexShrink: 0,
      display: 'inline-block',
    }}>
      {val >= 0 ? '↑' : '↓'}{Math.abs(val).toFixed(1)}%
    </span>
  )
}

// A single row (and its expanded sub-rows)
function BudgetRow({ dept, prevDepts, curr, perCap, yoy, level, allExpanded, onToggleAny, hovered, onHover, onDrill }) {
  const hasSubs = (dept.departments?.length ?? 0) > 0
  const isDrillable = hasSubs
  const color = deptColor(dept)
  const prevDept = prevDepts?.find(d => d.id === dept.id)
  const yoyVal = yoy ? yoyPct(dept.amount, prevDept?.amount) : null
  const isExpanded = allExpanded.has(dept.id)
  const isHovered = hovered === dept.id
  const pct = curr.totalBudget ? (dept.amount / curr.totalBudget) * 100 : 0

  const handleClick = () => {
    if (level === 0 && isDrillable) {
      // Top-level rows: drill into Sankey AND expand in table
      onDrill(dept.id)
    } else if (hasSubs) {
      onToggleAny(dept.id)
    }
  }

  return (
    <>
      <div
        role={hasSubs ? 'button' : undefined}
        aria-expanded={hasSubs ? isExpanded : undefined}
        tabIndex={hasSubs ? 0 : undefined}
        onClick={handleClick}
        onMouseEnter={() => onHover(dept.id)}
        onMouseLeave={() => onHover(null)}
        onKeyDown={hasSubs ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick() } } : undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: `0 20px 0 ${level === 0 ? 16 : 12 + level * 20}px`,
          minHeight: level === 0 ? 56 : 44,
          borderBottom: '1px solid #0F1826',
          cursor: hasSubs ? 'pointer' : 'default',
          background: isHovered
            ? 'rgba(46,65,112,0.14)'
            : isExpanded && level === 0
              ? 'rgba(46,65,112,0.07)'
              : 'transparent',
          transition: 'background 140ms',
          outline: 'none',
        }}
      >
        {/* Color accent (level 0 only) */}
        {level === 0 && (
          <div style={{
            width: 3,
            alignSelf: 'stretch',
            borderRadius: 2,
            background: color,
            flexShrink: 0,
            marginLeft: -4,
            marginRight: 4,
          }} />
        )}

        {/* Icon */}
        <span style={{
          fontSize: level === 0 ? 18 : 14,
          flexShrink: 0,
          opacity: level > 0 ? 0.65 : 1,
          width: 22,
          textAlign: 'center',
        }}>
          {dept.icon}
        </span>

        {/* Name + progress bar */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontWeight: level === 0 ? 700 : 500,
            color: isHovered ? '#E8C06A' : '#CBD5E8',
            fontSize: level === 0 ? 14 : 13,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            marginBottom: level === 0 ? 5 : 0,
            transition: 'color 140ms',
          }}>
            {dept.name}
            {hasSubs && level > 0 && (
              <span style={{ color: '#2E4170', fontSize: 11, fontWeight: 400, marginLeft: 6 }}>
                {dept.departments.length} sub-items
              </span>
            )}
          </div>
          {level === 0 && (
            <div style={{ height: 3, background: '#0F1826', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${Math.min(100, pct)}%`,
                background: color,
                borderRadius: 2,
                opacity: isHovered ? 1 : 0.7,
                transition: 'width 600ms cubic-bezier(0.16,1,0.3,1), opacity 140ms',
              }} />
            </div>
          )}
        </div>

        {/* Amount */}
        <span style={{
          fontFamily: 'Space Mono, monospace',
          fontSize: level === 0 ? 13 : 12,
          color: isHovered ? '#E8C06A' : '#CBD5E8',
          flexShrink: 0,
          width: 110,
          textAlign: 'right',
          transition: 'color 140ms',
        }}>
          {fmt(dept.amount, perCap, curr.population)}
        </span>

        {/* % of total */}
        <span style={{
          fontFamily: 'Space Mono, monospace',
          fontSize: 12,
          color: '#4F617A',
          flexShrink: 0,
          width: 56,
          textAlign: 'right',
        }}>
          {pctOf(dept.amount, curr.totalBudget)}
        </span>

        {/* YoY */}
        <div style={{ width: 80, flexShrink: 0, display: 'flex', justifyContent: 'flex-end' }}>
          <YoyBadge val={yoyVal} />
        </div>

        {/* Drill / expand indicator */}
        <div style={{ width: 20, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
          {hasSubs ? (
            <svg
              width="10" height="10"
              viewBox="0 0 10 10"
              style={{
                transform: isExpanded ? 'rotate(180deg)' : 'none',
                transition: 'transform 220ms cubic-bezier(0.16,1,0.3,1), color 140ms',
                color: isHovered ? '#E8C06A' : '#4F617A',
              }}
              aria-hidden="true"
            >
              <path d="M1 3L5 7L9 3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
        </div>
      </div>

      {/* Sub-rows (only expand inline for level >= 1 rows — level 0 drills via Sankey) */}
      {isExpanded && hasSubs && level > 0 && dept.departments.map(sub => (
        <BudgetRow
          key={sub.id}
          dept={sub}
          prevDepts={prevDept?.departments}
          curr={curr}
          perCap={perCap}
          yoy={yoy}
          level={level + 1}
          allExpanded={allExpanded}
          onToggleAny={onToggleAny}
          hovered={hovered}
          onHover={onHover}
          onDrill={onDrill}
        />
      ))}
    </>
  )
}

export default function BudgetTable({ depts, curr, prev, perCap, yoy, search, hovered, onHover, onDrill }) {
  const [expanded, setExpanded] = useState(new Set())

  const toggleRow = (id) => {
    setExpanded(s => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (depts.length === 0) {
    return (
      <div style={{ padding: '24px 24px 40px', color: '#4F617A', textAlign: 'center' }}>
        {search ? 'No departments match your search.' : 'No sub-departments to show.'}
      </div>
    )
  }

  return (
    <div style={{
      margin: '0 24px 40px',
      background: '#090D1A',
      border: '1px solid #0F1826',
      borderRadius: 8,
      overflow: 'hidden',
    }}>
      {/* Table header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 20px 10px 16px',
        borderBottom: '1px solid #1A2E4A',
        background: '#060A12',
      }}>
        <div style={{ flex: 1, fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Department
        </div>
        <div style={{ fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em', width: 110, textAlign: 'right' }}>
          Appropriated
        </div>
        <div style={{ fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em', width: 56, textAlign: 'right' }}>
          % Total
        </div>
        <div style={{ fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em', width: 80, textAlign: 'right' }}>
          YoY
        </div>
        <div style={{ width: 20 }} />
      </div>

      {depts.map(dept => (
        <BudgetRow
          key={dept.id}
          dept={dept}
          prevDepts={prev?.departments}
          curr={curr}
          perCap={perCap}
          yoy={yoy}
          level={0}
          allExpanded={expanded}
          onToggleAny={toggleRow}
          hovered={hovered}
          onHover={onHover}
          onDrill={onDrill}
        />
      ))}
    </div>
  )
}
