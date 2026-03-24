// src/components/Sidebar.jsx
import { useState, useRef, useEffect } from 'react'

function Toggle({ label, active, onToggle }) {
  return (
    <button
      aria-pressed={active}
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        padding: '7px 4px',
        background: 'transparent',
        border: 'none',
        borderRadius: 6,
        color: active ? '#CBD5E8' : '#4F617A',
        fontSize: 13,
        cursor: 'pointer',
        transition: 'color 140ms',
        fontFamily: 'Mulish, sans-serif',
      }}
    >
      <span>{label}</span>
      <div style={{
        width: 32,
        height: 18,
        borderRadius: 9,
        background: active ? '#E8C06A' : '#1A2E4A',
        position: 'relative',
        transition: 'background 200ms',
        flexShrink: 0,
      }}>
        <div style={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: active ? '#060A12' : '#4F617A',
          position: 'absolute',
          top: 3,
          left: active ? 17 : 3,
          transition: 'left 200ms, background 200ms',
        }} />
      </div>
    </button>
  )
}

export default function Sidebar({ cities, cityId, onCityChange, datasets, yearIdx, setYearIdx, search, onSearch, perCap, setPerCap, yoy, setYoy, onImport }) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).catch(() => {})
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 2200)
  }

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  const curr = datasets[yearIdx]

  return (
    <aside style={{
      width: 228,
      flexShrink: 0,
      background: '#090D1A',
      borderRight: '1px solid #0F1826',
      height: '100vh',
      position: 'sticky',
      top: 0,
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 18px 14px', borderBottom: '1px solid #0F1826' }}>
        <div style={{ fontFamily: 'DM Serif Display, serif', color: '#E8C06A', fontSize: 22, lineHeight: 1 }}>
          CivicLedger
        </div>
        <div style={{ fontSize: 12, color: '#4F617A', marginTop: 4 }}>
          Budget Transparency Explorer
        </div>
      </div>

      {/* City picker */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #0F1826' }}>
        <div style={{ fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
          City
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {cities.map(city => {
            const isActive = cityId === city.id
            return (
              <button
                key={city.id}
                aria-pressed={isActive}
                onClick={() => onCityChange(city.id)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: `1px solid ${isActive ? '#2E4170' : 'transparent'}`,
                  background: isActive ? 'rgba(46,65,112,0.25)' : 'transparent',
                  color: isActive ? '#CBD5E8' : '#4F617A',
                  fontSize: 13,
                  fontWeight: isActive ? 700 : 400,
                  cursor: 'pointer',
                  transition: 'all 140ms',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontFamily: 'Mulish, sans-serif',
                }}
              >
                <span style={{ fontSize: 16 }}>{city.emoji}</span>
                {city.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* Year selector */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #0F1826' }}>
        <div style={{ fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
          Fiscal Year
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {datasets.map((ds, i) => (
            <button
              key={ds.year}
              aria-pressed={yearIdx === i}
              onClick={() => setYearIdx(i)}
              style={{
                padding: '8px 10px',
                borderRadius: 6,
                border: `1px solid ${yearIdx === i ? '#2E4170' : 'transparent'}`,
                background: yearIdx === i ? 'rgba(46,65,112,0.25)' : 'transparent',
                color: yearIdx === i ? '#CBD5E8' : '#4F617A',
                fontFamily: 'Space Mono, monospace',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 140ms',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: yearIdx === i ? '#E8C06A' : '#2E4170',
                flexShrink: 0,
                transition: 'background 140ms',
              }} />
              FY{ds.year}
              <span style={{ fontSize: 10, color: '#4F617A', fontWeight: 400, marginLeft: 'auto', fontFamily: 'Space Mono, monospace' }}>
                ${(ds.totalBudget / 1e9).toFixed(1)}B
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #0F1826' }}>
        <div style={{ fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
          Search
        </div>
        <input
          value={search}
          onChange={e => onSearch(e.target.value)}
          placeholder="Search departments…"
          style={{
            width: '100%',
            padding: '7px 10px',
            background: '#060A12',
            border: '1px solid #0F1826',
            borderRadius: 6,
            color: '#CBD5E8',
            fontSize: 13,
            outline: 'none',
            fontFamily: 'Mulish, sans-serif',
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Display options */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #0F1826' }}>
        <div style={{ fontSize: 10, color: '#4F617A', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
          Display
        </div>
        <Toggle label="Per Resident" active={perCap} onToggle={() => setPerCap(v => !v)} />
        <Toggle label="YoY Comparison" active={yoy} onToggle={() => setYoy(v => !v)} />
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Actions */}
      <div style={{ padding: '14px 18px', borderTop: '1px solid #0F1826' }}>
        <button
          onClick={onImport}
          style={{
            width: '100%',
            padding: '8px',
            borderRadius: 6,
            border: 'none',
            background: '#E8C06A',
            color: '#060A12',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            marginBottom: 8,
            fontFamily: 'Mulish, sans-serif',
          }}
        >
          Import Data
        </button>
        <button
          onClick={handleShare}
          style={{
            width: '100%',
            padding: '8px',
            borderRadius: 6,
            border: '1px solid #0F1826',
            background: 'transparent',
            color: copied ? '#34D399' : '#4F617A',
            fontSize: 13,
            cursor: 'pointer',
            transition: 'all 140ms',
            fontFamily: 'Mulish, sans-serif',
          }}
        >
          {copied ? '✓ Copied!' : 'Share Link'}
        </button>
        <div style={{ fontSize: 10, color: '#2E4170', marginTop: 12, lineHeight: 1.5 }}>
          {curr?.source}
        </div>
      </div>
    </aside>
  )
}
