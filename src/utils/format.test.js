import { describe, it, expect } from 'vitest'
import { fmt, pctOf, yoyPct } from './format'

describe('fmt — dollar amounts', () => {
  it('formats billions with two decimals', () => {
    expect(fmt(16_770_000_000)).toBe('$16.77B')
    expect(fmt(3_890_000_000)).toBe('$3.89B')
    expect(fmt(1_000_000_000)).toBe('$1.00B')
  })
  it('formats millions with one decimal', () => {
    expect(fmt(980_000_000)).toBe('$980.0M')
    expect(fmt(500_000_000)).toBe('$500.0M')
    expect(fmt(1_000_000)).toBe('$1.0M')
  })
  it('formats thousands as whole number', () => {
    expect(fmt(500_000)).toBe('$500K')
    expect(fmt(1_000)).toBe('$1K')
  })
  it('formats sub-thousand as whole number', () => {
    expect(fmt(999)).toBe('$999')
    expect(fmt(0)).toBe('$0')
  })
})

describe('fmt — per capita', () => {
  const pop = 2_696_555
  it('formats per-capita >= 1000 as k/res with one decimal', () => {
    // $16.77B / 2,696,555 ≈ $6,219/res → $6.2k/res
    expect(fmt(16_770_000_000, true, pop)).toBe('$6.2k/res')
  })
  it('formats per-capita < 1000 as $/res whole number', () => {
    // $500,000 / 2,696,555 ≈ $0.19/res → rounds to $0/res
    expect(fmt(500_000, true, pop)).toBe('$0/res')
    // $980,000,000 / 2,696,555 ≈ $363/res
    expect(fmt(980_000_000, true, pop)).toBe('$363/res')
  })
})

describe('fmt — tier boundary rounding', () => {
  it('promotes 999.5M+ to B tier to avoid showing $1000.0M', () => {
    expect(fmt(999_500_000)).toBe('$1.00B')
  })
  it('keeps 994M in M tier', () => {
    expect(fmt(994_000_000)).toBe('$994.0M')
  })
})

describe('pctOf', () => {
  it('returns one-decimal percentage string', () => {
    expect(pctOf(3_220_000_000, 16_770_000_000)).toBe('19.2%')
    expect(pctOf(500, 1000)).toBe('50.0%')
  })
})

describe('pctOf — edge cases', () => {
  it('returns — when total is 0', () => {
    expect(pctOf(0, 0)).toBe('—')
  })
})

describe('yoyPct', () => {
  it('returns whole-number percentage change', () => {
    // (3.22B - 3.08B) / 3.08B * 100 ≈ 4.545...
    expect(yoyPct(3_220_000_000, 3_080_000_000)).toBeCloseTo(4.545, 1)
  })
  it('returns negative for decrease', () => {
    expect(yoyPct(900, 1000)).toBeCloseTo(-10, 1)
  })
  it('returns null when prior is null', () => {
    expect(yoyPct(1000, null)).toBeNull()
  })
  it('returns null when prior is undefined', () => {
    expect(yoyPct(1000, undefined)).toBeNull()
  })
  it('returns null when prior is 0', () => {
    expect(yoyPct(1000, 0)).toBeNull()
  })
})
