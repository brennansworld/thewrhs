import { useCollection } from '@/hooks/useCollection'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatCard, Skeleton, EmptyState, Button } from '@/components/ui'
import { formatCurrency, formatPnL, formatPercent, formatDate } from '@/lib/utils'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { ScanLine, TrendingUp, TrendingDown } from 'lucide-react'

export function DashboardPage() {
  const { cards, stats, loading } = useCollection()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const topGainers = [...cards]
    .filter(c => c.pnl_percent !== null)
    .sort((a, b) => (b.pnl_percent ?? 0) - (a.pnl_percent ?? 0))
    .slice(0, 5)

  const topLosers = [...cards]
    .filter(c => c.pnl_percent !== null && (c.pnl_percent ?? 0) < 0)
    .sort((a, b) => (a.pnl_percent ?? 0) - (b.pnl_percent ?? 0))
    .slice(0, 5)

  const recentlyAdded = [...cards]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)

  return (
    <div className="min-h-screen">
      <PageHeader
        title="DASHBOARD"
        subtitle={`${stats.card_count} cards tracked`}
        action={
          <Button onClick={() => navigate('/scan')} size="sm">
            <ScanLine size={14} />
            Add Card
          </Button>
        }
      />

      <div className="p-6 space-y-8">
        {/* ── Portfolio Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-md" />
            ))
          ) : (
            <>
              <StatCard
                label="Portfolio Value"
                value={formatCurrency(stats.total_value)}
                className="col-span-2 lg:col-span-1"
              />
              <StatCard
                label="Total Invested"
                value={formatCurrency(stats.total_cost_basis)}
              />
              <StatCard
                label="Total P&L"
                value={formatPnL(stats.total_pnl_dollars)}
                subvalue={formatPercent(stats.total_pnl_percent)}
                trend={stats.total_pnl_dollars >= 0 ? 'up' : 'down'}
              />
              <StatCard
                label="Cards Tracked"
                value={stats.card_count.toString()}
              />
            </>
          )}
        </div>

        {/* ── Empty State ── */}
        {!loading && cards.length === 0 && (
          <EmptyState
            icon="🎴"
            title="NO CARDS YET"
            description="Scan your first card to start tracking your collection and P&L."
            action={
              <Button onClick={() => navigate('/scan')}>
                <ScanLine size={14} />
                Scan Your First Card
              </Button>
            }
          />
        )}

        {/* ── Top Movers ── */}
        {cards.length > 0 && (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Gainers */}
            <div className="bg-wrhs-surface border border-wrhs-border rounded-md">
              <div className="flex items-center gap-2 px-5 py-4 border-b border-wrhs-border">
                <TrendingUp size={14} className="text-wrhs-gain" />
                <span className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Top Gainers</span>
              </div>
              <div className="divide-y divide-wrhs-border">
                {loading
                  ? Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="px-5 py-3"><Skeleton className="h-8" /></div>
                    ))
                  : topGainers.length === 0
                  ? <div className="px-5 py-8 text-center text-wrhs-muted text-sm">No comp data yet</div>
                  : topGainers.map(card => (
                      <div
                        key={card.id}
                        onClick={() => navigate(`/collection/${card.id}`)}
                        className="flex items-center justify-between px-5 py-3 hover:bg-wrhs-surface2 cursor-pointer transition-colors duration-fast"
                      >
                        <div>
                          <div className="text-sm text-wrhs-text font-medium">{card.player_name}</div>
                          <div className="font-mono text-[10px] text-wrhs-muted">
                            {card.year} {card.set_name}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-sm text-wrhs-gain">
                            {formatPercent(card.pnl_percent)}
                          </div>
                          <div className="font-mono text-[10px] text-wrhs-muted">
                            {formatPnL(card.pnl_dollars)}
                          </div>
                        </div>
                      </div>
                    ))
                }
              </div>
            </div>

            {/* Losers */}
            <div className="bg-wrhs-surface border border-wrhs-border rounded-md">
              <div className="flex items-center gap-2 px-5 py-4 border-b border-wrhs-border">
                <TrendingDown size={14} className="text-wrhs-loss" />
                <span className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Watch List</span>
              </div>
              <div className="divide-y divide-wrhs-border">
                {loading
                  ? Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="px-5 py-3"><Skeleton className="h-8" /></div>
                    ))
                  : topLosers.length === 0
                  ? <div className="px-5 py-8 text-center text-wrhs-muted text-sm">No losses tracked</div>
                  : topLosers.map(card => (
                      <div
                        key={card.id}
                        onClick={() => navigate(`/collection/${card.id}`)}
                        className="flex items-center justify-between px-5 py-3 hover:bg-wrhs-surface2 cursor-pointer transition-colors duration-fast"
                      >
                        <div>
                          <div className="text-sm text-wrhs-text font-medium">{card.player_name}</div>
                          <div className="font-mono text-[10px] text-wrhs-muted">
                            {card.year} {card.set_name}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-sm text-wrhs-loss">
                            {formatPercent(card.pnl_percent)}
                          </div>
                          <div className="font-mono text-[10px] text-wrhs-muted">
                            {formatPnL(card.pnl_dollars)}
                          </div>
                        </div>
                      </div>
                    ))
                }
              </div>
            </div>
          </div>
        )}

        {/* ── Recently Added ── */}
        {recentlyAdded.length > 0 && (
          <div className="bg-wrhs-surface border border-wrhs-border rounded-md">
            <div className="px-5 py-4 border-b border-wrhs-border">
              <span className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Recently Added</span>
            </div>
            <div className="divide-y divide-wrhs-border">
              {recentlyAdded.map(card => (
                <div
                  key={card.id}
                  onClick={() => navigate(`/collection/${card.id}`)}
                  className="flex items-center justify-between px-5 py-3 hover:bg-wrhs-surface2 cursor-pointer transition-colors duration-fast"
                >
                  <div>
                    <div className="text-sm text-wrhs-text font-medium">{card.player_name}</div>
                    <div className="font-mono text-[10px] text-wrhs-muted">
                      {card.year} {card.set_name}
                      {card.is_graded && card.grading_company && card.grade &&
                        ` · ${card.grading_company} ${card.grade}`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm text-wrhs-text">
                      {formatCurrency(card.current_value)}
                    </div>
                    <div className="font-mono text-[10px] text-wrhs-muted">
                      {formatDate(card.created_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── AI Insights placeholder (Pro/Elite) ── */}
        {profile?.subscription_tier === 'free' && (
          <div className="bg-wrhs-surface border border-wrhs-accent/20 rounded-md p-6 text-center">
            <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-accent mb-2">
              Pro Feature
            </div>
            <h3 className="font-display text-xl tracking-widest text-wrhs-text mb-2">AI MARKET INSIGHTS</h3>
            <p className="text-sm text-wrhs-muted mb-4 max-w-sm mx-auto">
              Upgrade to Pro to unlock sell signals, trend alerts, and AI-powered portfolio analysis.
            </p>
            <Button onClick={() => navigate('/settings')} variant="secondary" size="sm">
              Upgrade to Pro
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
