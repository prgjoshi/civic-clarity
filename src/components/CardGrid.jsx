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
        const isDrillable = (dept.departments?.length ?? 0) > 0
        const prevDept = prev?.departments.find(d => d.id === dept.id)
        const yoyVal = yoy ? yoyPct(dept.amount, prevDept?.amount) : null
        const pct = Math.max(0, parseFloat(pctOf(dept.amount, curr.totalBudget)) || 0)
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
              transition: 'transform 140ms, box-shadow 140ms, border-color 140ms',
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
                <span>{(dept.departments?.length ?? 0) > 0 ? `${dept.departments?.length} sub-items` : 'leaf'}</span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
