import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { computePnL } from '@/lib/utils'
import type { CardRecord, CardWithPnL, CollectionFilters } from '@/types'
import { useAuth } from './useAuth'

const DEFAULT_FILTERS: CollectionFilters = {
  sport:          null,
  status:         null,
  is_graded:      null,
  search:         '',
  sort_field:     'created_at',
  sort_direction: 'desc',
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string) => (supabase as any).from(table)

export function useCollection() {
  const { user } = useAuth()
  const [cards, setCards] = useState<CardWithPnL[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<CollectionFilters>(DEFAULT_FILTERS)

  const fetchCards = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      let query = db('card_records').select('*').eq('user_id', user.id)
      if (filters.sport)            query = query.eq('sport', filters.sport)
      if (filters.status)           query = query.eq('status', filters.status)
      if (filters.is_graded !== null) query = query.eq('is_graded', filters.is_graded)
      if (filters.search)           query = query.or(`player_name.ilike.%${filters.search}%,set_name.ilike.%${filters.search}%`)
      query = query.order(filters.sort_field, { ascending: filters.sort_direction === 'asc' })
      const { data, error: fetchError } = await query
      if (fetchError) throw fetchError
      const withPnL: CardWithPnL[] = (data as CardRecord[]).map((card) => {
        const { dollars, percent } = computePnL(card.cost_basis, card.current_value)
        return { ...card, pnl_dollars: dollars, pnl_percent: percent }
      })
      setCards(withPnL)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collection')
    } finally {
      setLoading(false)
    }
  }, [user, filters])

  useEffect(() => { fetchCards() }, [fetchCards])

  async function addCard(card: Omit<CardRecord, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<CardRecord> {
    if (!user) throw new Error('Not authenticated')
    const { data, error } = await db('card_records').insert({ ...card, user_id: user.id }).select().single()
    if (error) throw error
    await fetchCards()
    return data as CardRecord
  }

  async function updateCard(id: string, updates: Partial<CardRecord>): Promise<void> {
    const { error } = await db('card_records').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id)
    if (error) throw error
    await fetchCards()
  }

  async function deleteCard(id: string): Promise<void> {
    const { error } = await db('card_records').delete().eq('id', id)
    if (error) throw error
    await fetchCards()
  }

  const stats = {
    total_value:      cards.reduce((sum, c) => sum + (c.current_value ?? 0), 0),
    total_cost_basis: cards.reduce((sum, c) => sum + c.cost_basis, 0),
    card_count:       cards.length,
    get total_pnl_dollars() { return this.total_value - this.total_cost_basis },
    get total_pnl_percent() {
      return this.total_cost_basis > 0 ? (this.total_pnl_dollars / this.total_cost_basis) * 100 : 0
    },
  }

  return { cards, loading, error, filters, setFilters, stats, addCard, updateCard, deleteCard, refetch: fetchCards }
}
