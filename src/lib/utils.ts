import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

// ─── Tailwind class merge ─────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─── Currency formatting ──────────────────────────────────────────────────────
export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

// ─── P&L formatting ───────────────────────────────────────────────────────────
export function formatPnL(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const prefix = value >= 0 ? '+' : ''
  return `${prefix}${formatCurrency(value)}`
}

// ─── Percentage formatting ────────────────────────────────────────────────────
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const prefix = value >= 0 ? '+' : ''
  return `${prefix}${value.toFixed(1)}%`
}

// ─── Date formatting ──────────────────────────────────────────────────────────
export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return '1d ago'
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  if (diffDays < 365) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// ─── Card display name ────────────────────────────────────────────────────────
export function cardDisplayName(
  year: number,
  player: string,
  setName: string,
  parallel?: string | null
): string {
  const base = `${year} ${player} ${setName}`
  return parallel ? `${base} — ${parallel}` : base
}

// ─── Serial number display ────────────────────────────────────────────────────
export function serialDisplay(
  serial: number | null,
  total: number | null
): string | null {
  if (!serial || !total) return null
  return `${serial}/${total}`
}

// ─── Grade display ────────────────────────────────────────────────────────────
export function gradeDisplay(
  company: string | null,
  grade: number | null
): string | null {
  if (!company || !grade) return null
  return `${company} ${grade}`
}

// ─── Compute P&L ──────────────────────────────────────────────────────────────
export function computePnL(
  costBasis: number,
  currentValue: number | null
): { dollars: number | null; percent: number | null } {
  if (currentValue === null) return { dollars: null, percent: null }
  const dollars = currentValue - costBasis
  const percent = costBasis > 0 ? (dollars / costBasis) * 100 : null
  return { dollars, percent }
}

// ─── Card fingerprint (cache key) ─────────────────────────────────────────────
export function cardFingerprint(params: {
  player_name: string
  year: number
  set_name: string
  parallel_name?: string | null
  is_graded?: boolean
  grading_company?: string | null
  grade?: number | null
}): string {
  const parts = [
    params.player_name.toLowerCase().replace(/\s+/g, '-'),
    params.year.toString(),
    params.set_name.toLowerCase().replace(/\s+/g, '-'),
    params.parallel_name?.toLowerCase().replace(/\s+/g, '-') ?? 'base',
    params.is_graded ? `${params.grading_company}-${params.grade}` : 'raw',
  ]
  return parts.join('::')
}

// ─── Subscription feature gates ───────────────────────────────────────────────
import type { SubscriptionTier } from '@/types'

export const TIER_LIMITS = {
  free:  { max_cards: 50 },
  pro:   { max_cards: Infinity },
  elite: { max_cards: Infinity },
} as const

export function canAccessFeature(
  tier: SubscriptionTier,
  feature:
    | 'ai_insights'
    | 'trend_velocity'
    | 'sell_signals'
    | 'break_tracker'
    | 'grade_arbitrage'
    | 'csv_export'
    | 'price_alerts'
): boolean {
  const gates: Record<typeof feature, SubscriptionTier[]> = {
    ai_insights:     ['pro', 'elite'],
    trend_velocity:  ['pro', 'elite'],
    sell_signals:    ['pro', 'elite'],
    break_tracker:   ['elite'],
    grade_arbitrage: ['elite'],
    csv_export:      ['pro', 'elite'],
    price_alerts:    ['pro', 'elite'],
  }
  return gates[feature].includes(tier)
}

export function isAtCardLimit(tier: SubscriptionTier, cardCount: number): boolean {
  return cardCount >= TIER_LIMITS[tier].max_cards
}
