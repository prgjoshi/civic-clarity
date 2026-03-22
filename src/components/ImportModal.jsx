// src/components/ImportModal.jsx
import { useState, useEffect, useCallback } from 'react'

const SCHEMA_HINT = `[
  {
    "year": 2024,
    "city": "Houston",
    "state": "TX",
    "population": 2400000,
    "totalBudget": 7000000000,
    "source": "City of Houston FY2024 Budget",
    "departments": [
      {
        "id": "public-safety",
        "name": "Public Safety",
        "amount": 2100000000,
        "color": "#FF4757",
        "icon": "🛡️",
        "description": "Police and fire services.",
        "departments": []
      }
    ]
  }
]`

export default function ImportModal({ open, onClose, onImport }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const handleClose = useCallback(() => {
    setText('')
    setError('')
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') handleClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, handleClose])

  const handleImport = () => {
    setError('')
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      setError('Invalid JSON — check for missing commas or brackets.')
      return
    }
    if (!Array.isArray(parsed)) parsed = [parsed]
    const valid = parsed.every(d =>
      typeof d.year === 'number' &&
      typeof d.city === 'string' &&
      typeof d.totalBudget === 'number' &&
      Array.isArray(d.departments) && d.departments.length > 0
    )
    if (!valid) {
      setError('Each dataset must have year (number), city (string), totalBudget (number), and a non-empty departments array.')
      return
    }
    const sorted = [...parsed].sort((a, b) => b.year - a.year)
    onImport(sorted)
    setText('')
    setError('')
  }

  if (!open) return null

  return (
    <div
      onClick={handleClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(6,10,18,0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-modal-title"
        style={{
          background: '#090D1A',
          border: '1px solid #1A2E4A',
          borderRadius: 12,
          padding: 32,
          width: '100%',
          maxWidth: 640,
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        <h2 id="import-modal-title" style={{ fontFamily: 'DM Serif Display, serif', color: '#CBD5E8', margin: '0 0 8px', fontSize: 24 }}>
          Import City Data
        </h2>
        <p style={{ color: '#4F617A', fontSize: 14, margin: '0 0 20px', lineHeight: 1.6 }}>
          Paste a JSON array of city budget datasets. Each entry must have <code style={{ color: '#E8C06A' }}>year</code>, <code style={{ color: '#E8C06A' }}>city</code>, <code style={{ color: '#E8C06A' }}>totalBudget</code>, and <code style={{ color: '#E8C06A' }}>departments</code>.
          The <code style={{ color: '#E8C06A' }}>id</code> field on each department is used to match years for YoY comparison — keep IDs consistent across years.
        </p>

        <details style={{ marginBottom: 16 }}>
          <summary style={{ color: '#E8C06A', cursor: 'pointer', fontSize: 13 }}>Show schema template</summary>
          <pre style={{ background: '#060A12', border: '1px solid #0F1826', borderRadius: 6, padding: 12, fontSize: 11, color: '#4F617A', overflow: 'auto', marginTop: 8 }}>
            {SCHEMA_HINT}
          </pre>
        </details>

        <textarea
          autoFocus
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Paste JSON here…"
          style={{
            width: '100%',
            height: 200,
            background: '#060A12',
            border: `1px solid ${error ? '#F87171' : '#0F1826'}`,
            borderRadius: 6,
            color: '#CBD5E8',
            fontFamily: 'Space Mono, monospace',
            fontSize: 12,
            padding: 12,
            outline: 'none',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />

        {error && (
          <div style={{ color: '#F87171', fontSize: 13, margin: '8px 0' }}>{error}</div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
          <button
            onClick={handleClose}
            style={{ padding: '8px 18px', borderRadius: 6, border: '1px solid #0F1826', background: 'transparent', color: '#4F617A', cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            style={{ padding: '8px 18px', borderRadius: 6, border: 'none', background: '#E8C06A', color: '#060A12', fontWeight: 700, cursor: 'pointer' }}
          >
            Import
          </button>
        </div>
      </div>
    </div>
  )
}
