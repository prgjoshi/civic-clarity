export function fmt(amount, perCap = false, population = null) {
  if (perCap && population) {
    const perRes = amount / population
    if (perRes >= 1000) return `$${(perRes / 1000).toFixed(1)}k/res`
    return `$${Math.round(perRes)}/res`
  }
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`
  if (amount >= 1_000_000)     return `$${(amount / 1_000_000).toFixed(1)}M`
  if (amount >= 1_000)         return `$${Math.round(amount / 1_000)}K`
  return `$${Math.round(amount)}`
}

export function pctOf(amount, total) {
  return `${((amount / total) * 100).toFixed(1)}%`
}

export function yoyPct(current, prior) {
  if (prior == null || prior === 0) return null
  return ((current - prior) / prior) * 100
}
