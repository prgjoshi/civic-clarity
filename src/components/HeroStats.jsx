// src/components/HeroStats.jsx
import { fmt, pctOf, yoyPct } from '../utils/format'

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: '#090D1A',
      border: '1px solid #0F1826',
      borderRadius: 8,
      padding: '16px 20px',
      flex: '1 1 160px',
    }}>
      <div style={{ fontSize: 11, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 22, fontWeight: 700, color: accent || '#CBD5E8' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#4F617A', marginTop: 4 }}>{sub}</div>}
    </div>
  )
}

export default function HeroStats({ curr, prev, yoy, perCap }) {
  if (!curr) return null
  const debtDept = curr.departments.find(d => d.id === 'debt-pension')
  const debtPct = debtDept ? pctOf(debtDept.amount, curr.totalBudget) : null
  const totalYoy = yoy ? yoyPct(curr.totalBudget, prev?.totalBudget) : null

  return (
    <div style={{ display: 'flex', gap: 12, padding: '16px 24px', flexWrap: 'wrap' }}>
      <StatCard
        label="Total Budget"
        value={fmt(curr.totalBudget, perCap, curr.population)}
        sub={totalYoy !== null ? (
          <span style={{ color: totalYoy >= 0 ? '#34D399' : '#F87171' }}>
            {totalYoy >= 0 ? '↑' : '↓'}{Math.abs(totalYoy).toFixed(1)}% vs FY{prev?.year}
          </span>
        ) : null}
      />
      <StatCard
        label="Per Resident"
        value={fmt(curr.totalBudget, true, curr.population)}
        sub={`Population: ${curr.population ? curr.population.toLocaleString() : 'N/A'}`}
      />
      <StatCard
        label="Top Departments"
        value={curr.departments.length}
        sub="categories"
      />
      <StatCard
        label="Fiscal Year"
        value={`FY${curr.year}`}
        sub={`${curr.city}, ${curr.state}`}
      />
      <StatCard
        label="Debt & Pension"
        value={debtPct ?? '—'}
        sub={debtPct ? 'of total budget' : 'not found in data'}
        accent={debtPct ? '#F87171' : undefined}
      />
    </div>
  )
}
