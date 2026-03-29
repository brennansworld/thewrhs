// ─── CollectionPage ───────────────────────────────────────────────────────────
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCollection } from '@/hooks/useCollection'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, EmptyState, Skeleton, Input } from '@/components/ui'
import { formatCurrency, formatPnL, formatPercent, cn } from '@/lib/utils'
import { ScanLine, LayoutGrid, List } from 'lucide-react'
import type { ViewMode } from '@/types'

export function CollectionPage() {
  const { cards, loading, filters, setFilters } = useCollection()
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const navigate = useNavigate()

  return (
    <div className="min-h-screen">
      <PageHeader
        title="COLLECTION"
        subtitle={`${cards.length} cards`}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={cn('p-2 rounded transition-colors', viewMode === 'grid' ? 'text-wrhs-accent' : 'text-wrhs-muted hover:text-wrhs-text')}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn('p-2 rounded transition-colors', viewMode === 'list' ? 'text-wrhs-accent' : 'text-wrhs-muted hover:text-wrhs-text')}
            >
              <List size={16} />
            </button>
            <Button onClick={() => navigate('/scan')} size="sm">
              <ScanLine size={14} /> Add Card
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="px-6 py-4 border-b border-wrhs-border">
        <Input
          placeholder="Search player, set, year..."
          value={filters.search}
          onChange={e => setFilters({ ...filters, search: e.target.value })}
          className="max-w-sm"
        />
      </div>

      <div className="p-6">
        {loading ? (
          <div className={cn(
            viewMode === 'grid'
              ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4'
              : 'flex flex-col gap-2'
          )}>
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className={viewMode === 'grid' ? 'card-aspect rounded-md' : 'h-16 rounded'} />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <EmptyState
            icon="🎴"
            title="NO CARDS YET"
            description="Scan your first card to start tracking your collection."
            action={<Button onClick={() => navigate('/scan')}><ScanLine size={14} /> Scan Card</Button>}
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {cards.map(card => (
              <div
                key={card.id}
                onClick={() => navigate(`/collection/${card.id}`)}
                className="group cursor-pointer bg-wrhs-surface border border-wrhs-border rounded-md overflow-hidden hover:border-wrhs-border2 transition-all duration-default"
              >
                {/* Card image */}
                <div className="card-aspect bg-wrhs-surface2 relative">
                  {card.image_url ? (
                    <img src={card.image_url} alt={card.player_name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-3xl">🎴</span>
                    </div>
                  )}
                  {/* Value overlay */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-wrhs-bg/90 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-default">
                    <div className="font-mono text-xs text-wrhs-text">{formatCurrency(card.current_value)}</div>
                  </div>
                </div>
                {/* Card info */}
                <div className="p-2.5">
                  <div className="text-xs font-medium text-wrhs-text truncate">{card.player_name}</div>
                  <div className="font-mono text-[10px] text-wrhs-muted">{card.year} · {card.set_name}</div>
                  {card.pnl_percent !== null && (
                    <div className={cn('font-mono text-[10px] mt-1', card.pnl_percent >= 0 ? 'text-wrhs-gain' : 'text-wrhs-loss')}>
                      {formatPercent(card.pnl_percent)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-wrhs-surface border border-wrhs-border rounded-md divide-y divide-wrhs-border">
            {cards.map(card => (
              <div
                key={card.id}
                onClick={() => navigate(`/collection/${card.id}`)}
                className="flex items-center gap-4 px-5 py-3 hover:bg-wrhs-surface2 cursor-pointer transition-colors duration-fast"
              >
                <div className="w-10 h-14 bg-wrhs-surface2 rounded flex-shrink-0 flex items-center justify-center text-lg overflow-hidden">
                  {card.image_url ? (
                    <img src={card.image_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                  ) : '🎴'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-wrhs-text truncate">{card.player_name}</div>
                  <div className="font-mono text-[10px] text-wrhs-muted">
                    {card.year} {card.set_name}
                    {card.is_graded && card.grading_company && ` · ${card.grading_company} ${card.grade}`}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-mono text-sm text-wrhs-text">{formatCurrency(card.current_value)}</div>
                  <div className={cn('font-mono text-[10px]', (card.pnl_percent ?? 0) >= 0 ? 'text-wrhs-gain' : 'text-wrhs-loss')}>
                    {formatPnL(card.pnl_dollars)} · {formatPercent(card.pnl_percent)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
