// ─── Subscription Tiers ──────────────────────────────────────────────────────
export type SubscriptionTier = 'free' | 'pro' | 'elite'

export type Sport = 'baseball' | 'basketball' | 'football' | 'hockey' | 'soccer' | 'other'

export type GradingCompany = 'PSA' | 'BGS' | 'SGC' | 'CSG' | 'HGA' | 'other'

export type AutoType = 'on-card' | 'sticker'

export type RelicType = 'jersey' | 'patch' | 'logo' | 'laundry-tag' | 'bat' | 'other'

export type CardStatus = 'holding' | 'watch' | 'ready-to-sell' | 'sold'

export type AcquisitionSource = 'ebay' | 'break' | 'lcs' | 'trade' | 'personal' | 'other'

export type ConditionRaw =
  | 'poor'
  | 'good'
  | 'very-good'
  | 'excellent'
  | 'near-mint'
  | 'mint'

// ─── User Profile ─────────────────────────────────────────────────────────────
export interface UserProfile {
  id: string
  user_id: string
  username: string | null
  avatar_url: string | null
  subscription_tier: SubscriptionTier
  stripe_customer_id: string | null
  created_at: string
  updated_at: string
}

// ─── Card Record (primary data model) ────────────────────────────────────────
export interface CardRecord {
  id: string
  user_id: string

  // Core identification
  player_name: string
  year: number
  set_name: string
  card_number: string | null
  team: string | null
  sport: Sport

  // Variant details
  parallel_name: string | null
  is_numbered: boolean
  serial_number: number | null   // e.g. 47
  serial_total: number | null    // e.g. 150  →  47/150
  has_auto: boolean
  auto_type: AutoType | null
  has_relic: boolean
  relic_type: RelicType | null

  // Condition / grade
  is_graded: boolean
  grading_company: GradingCompany | null
  grade: number | null           // e.g. 9, 9.5, 10
  cert_number: string | null
  condition_raw: ConditionRaw | null

  // Financial
  cost_basis: number             // what was paid in USD
  acquisition_date: string       // ISO date string
  acquisition_source: AcquisitionSource
  current_value: number | null
  value_updated_at: string | null

  // Meta
  status: CardStatus
  image_url: string | null
  notes: string | null
  break_id: string | null        // FK → break_logs.id

  created_at: string
  updated_at: string
}

// Computed P&L — derived, never stored
export interface CardWithPnL extends CardRecord {
  pnl_dollars: number | null     // current_value - cost_basis
  pnl_percent: number | null     // (pnl_dollars / cost_basis) * 100
}

// ─── Break / Lot ──────────────────────────────────────────────────────────────
export interface BreakLog {
  id: string
  user_id: string
  product_name: string           // e.g. "2024 Bowman Chrome Hobby"
  break_date: string             // ISO date string
  total_cost: number             // USD paid for the break/box
  platform: string | null        // e.g. "eBay Live", "Whatnot", "COMC"
  notes: string | null
  created_at: string
}

// Break with computed totals
export interface BreakWithStats extends BreakLog {
  card_count: number
  total_value: number | null
  roi_dollars: number | null     // total_value - total_cost
  roi_percent: number | null
  cards: CardRecord[]
}

// ─── eBay Comps ───────────────────────────────────────────────────────────────
export interface EbayComp {
  title: string
  sold_price: number
  sold_date: string              // ISO date string
  listing_url: string
  condition: string | null
  is_graded: boolean
}

export interface CompsResult {
  card_fingerprint: string
  comps_raw: EbayComp[]          // ungraded / unknown
  comps_graded: EbayComp[]       // graded listings
  price_low: number | null
  price_median: number | null
  price_high: number | null
  comp_count: number
  fetched_at: string
  is_limited_data: boolean       // true if fewer than 3 comps
}

// ─── Claude Card ID ───────────────────────────────────────────────────────────
export interface ClaudeCardIdResult {
  player_name: string | null
  year: number | null
  set_name: string | null
  card_number: string | null
  team: string | null
  sport: Sport | null
  confidence_score: number       // 0–1
}

// ─── AI Insight ───────────────────────────────────────────────────────────────
export type InsightType =
  | 'sell-signal'
  | 'spike-alert'
  | 'portfolio-summary'
  | 'grade-arbitrage'
  | 'trend-warning'

export interface AiInsight {
  id: string
  type: InsightType
  headline: string               // short — shown in feed
  body: string                   // full explanation
  card_id: string | null         // if card-specific
  card_name: string | null       // denormalized for display
  confidence: 'high' | 'medium' | 'low'
  generated_at: string
  dismissed: boolean
}

// ─── Portfolio Snapshot ───────────────────────────────────────────────────────
export interface PortfolioSnapshot {
  id: string
  user_id: string
  total_value: number
  total_cost_basis: number
  card_count: number
  snapshot_date: string          // YYYY-MM-DD
}

// ─── Dashboard Summary ────────────────────────────────────────────────────────
export interface DashboardSummary {
  total_value: number
  total_cost_basis: number
  total_pnl_dollars: number
  total_pnl_percent: number
  card_count: number
  top_gainers: CardWithPnL[]
  top_losers: CardWithPnL[]
  recently_added: CardRecord[]
  value_history: PortfolioSnapshot[]
}

// ─── Comp Cache (internal) ────────────────────────────────────────────────────
export interface CompCache {
  id: string
  card_fingerprint: string
  comps_json: CompsResult
  fetched_at: string
  expires_at: string
}

// ─── Stripe ──────────────────────────────────────────────────────────────────
export interface StripeSubscription {
  subscription_id: string
  tier: SubscriptionTier
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
  current_period_end: string
}

// ─── UI State helpers ─────────────────────────────────────────────────────────
export interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

export type ViewMode = 'grid' | 'list'

export type SortField =
  | 'current_value'
  | 'pnl_dollars'
  | 'pnl_percent'
  | 'cost_basis'
  | 'created_at'
  | 'player_name'
  | 'year'

export type SortDirection = 'asc' | 'desc'

export interface CollectionFilters {
  sport: Sport | null
  status: CardStatus | null
  is_graded: boolean | null
  search: string
  sort_field: SortField
  sort_direction: SortDirection
}
