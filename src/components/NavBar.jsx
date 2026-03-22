// src/components/NavBar.jsx
import { useState, useRef, useEffect } from 'react'

function PillToggle({ label, active, onToggle }) {
  return (
    <button
      aria-pressed={active}
      onClick={onToggle}
      style={{
        padding: '5px 12px',
        borderRadius: 20,
        border: `1px solid ${active ? '#E8C06A' : '#0F1826'}`,
        background: active ? 'rgba(232,192,106,0.12)' : 'transparent',
        color: active ? '#E8C06A' : '#4F617A',
        fontSize: 12,
        cursor: 'pointer',
        transition: 'all 140ms',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </button>
  )
}

export default function NavBar({ datasets, yearIdx, setYearIdx, search, onSearch, perCap, setPerCap, yoy, setYoy, onImport }) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).catch(() => {})
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 2200)
  }

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      height: 54,
      background: 'rgba(9,13,26,0.85)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid #0F1826',
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      gap: 12,
    }}>
      {/* Logo */}
      <span style={{ fontFamily: 'DM Serif Display, serif', color: '#E8C06A', fontSize: 20, marginRight: 8, flexShrink: 0 }}>
        CivicLedger
      </span>

      {/* Year toggles */}
      <div role="group" aria-label="Select fiscal year" style={{ display: 'flex', gap: 4 }}>
        {datasets.map((ds, i) => (
          <button
            key={ds.year}
            aria-pressed={yearIdx === i}
            onClick={() => setYearIdx(i)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: 'none',
              background: yearIdx === i ? '#E8C06A' : 'transparent',
              color: yearIdx === i ? '#060A12' : '#4F617A',
              fontFamily: 'Space Mono, monospace',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 140ms',
            }}
          >
            FY{ds.year}
          </button>
        ))}
      </div>

      {/* Search — controlled input so parent can clear it */}
      <input
        className="nav-search"
        value={search}
        onChange={e => onSearch(e.target.value)}
        placeholder="Search departments…"
        style={{
          flex: 1,
          minWidth: 0,
          maxWidth: 240,
          padding: '6px 12px',
          background: '#060A12',
          border: '1px solid #0F1826',
          borderRadius: 6,
          color: '#CBD5E8',
          fontSize: 13,
          outline: 'none',
          fontFamily: 'Mulish, sans-serif',
        }}
      />

      {/* Pill toggles */}
      <div className="nav-pills" style={{ display: 'flex', gap: 4 }}>
        <PillToggle label="Per Resident" active={perCap} onToggle={() => setPerCap(v => !v)} />
        <PillToggle label="YoY Compare" active={yoy}    onToggle={() => setYoy(v => !v)} />
      </div>

      {/* Share */}
      <button
        onClick={handleShare}
        style={{
          padding: '5px 12px',
          borderRadius: 6,
          border: '1px solid #0F1826',
          background: 'transparent',
          color: copied ? '#34D399' : '#4F617A',
          fontSize: 12,
          cursor: 'pointer',
          transition: 'all 140ms',
          whiteSpace: 'nowrap',
        }}
      >
        {copied ? 'Copied!' : 'Share'}
      </button>

      {/* Import */}
      <button
        onClick={onImport}
        style={{
          padding: '5px 14px',
          borderRadius: 6,
          border: 'none',
          background: '#E8C06A',
          color: '#060A12',
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        Import Data
      </button>
    </nav>
  )
}
