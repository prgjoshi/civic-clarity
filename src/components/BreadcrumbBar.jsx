// src/components/BreadcrumbBar.jsx
export default function BreadcrumbBar({ crumbs, cityName, drillTo }) {
  return (
    <nav style={{ padding: '12px 24px', fontSize: 14, color: '#4F617A', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span
        onClick={() => drillTo(0)}
        style={{ cursor: 'pointer', color: '#E8C06A' }}
      >
        {cityName}
      </span>
      {crumbs.map((crumb, i) => (
        <span key={crumb.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: '#2E4170' }}>›</span>
          {i < crumbs.length - 1 ? (
            <span
              onClick={() => drillTo(i + 1)}
              style={{ cursor: 'pointer', color: '#E8C06A' }}
            >
              {crumb.name}
            </span>
          ) : (
            <span style={{ fontWeight: 700, color: '#CBD5E8' }}>{crumb.name}</span>
          )}
        </span>
      ))}
    </nav>
  )
}
