import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { BreakLog, BreakWithStats, CardRecord } from '@/types'
import { useAuth } from './useAuth'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string) => (supabase as any).from(table)

export function useBreaks() {
  const { user } = useAuth()
  const [breaks, setBreaks] = useState<BreakWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchBreaks = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const { data: breakData, error: breakError } = await db('break_logs')
        .select('*').eq('user_id', user.id).order('break_date', { ascending: false })
      if (breakError) throw breakError

      const { data: cardData, error: cardError } = await db('card_records')
        .select('*').eq('user_id', user.id).not('break_id', 'is', null)
      if (cardError) throw cardError

      const withStats: BreakWithStats[] = (breakData as BreakLog[]).map((b) => {
        const breakCards = (cardData as CardRecord[]).filter(c => c.break_id === b.id)
        const totalValue = breakCards.reduce((sum, c) => sum + (c.current_value ?? 0), 0)
        const roiDollars = totalValue - b.total_cost
        const roiPercent = b.total_cost > 0 ? (roiDollars / b.total_cost) * 100 : null
        return { ...b, card_count: breakCards.length, total_value: totalValue, roi_dollars: roiDollars, roi_percent: roiPercent, cards: breakCards }
      })
      setBreaks(withStats)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load breaks')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { fetchBreaks() }, [fetchBreaks])

  async function addBreak(breakData: Omit<BreakLog, 'id' | 'user_id' | 'created_at'>): Promise<BreakLog> {
    if (!user) throw new Error('Not authenticated')
    const { data, error } = await db('break_logs').insert({ ...breakData, user_id: user.id }).select().single()
    if (error) throw error
    await fetchBreaks()
    return data as BreakLog
  }

  async function deleteBreak(id: string): Promise<void> {
    const { error } = await db('break_logs').delete().eq('id', id)
    if (error) throw error
    await fetchBreaks()
  }

  const breakStats = {
    total_breaks:   breaks.length,
    total_invested: breaks.reduce((sum, b) => sum + b.total_cost, 0),
    total_value:    breaks.reduce((sum, b) => sum + (b.total_value ?? 0), 0),
    get total_roi() { return this.total_value - this.total_invested },
    get avg_roi_percent() {
      return this.total_invested === 0 ? 0 : (this.total_roi / this.total_invested) * 100
    },
  }

  return { breaks, loading, error, breakStats, addBreak, deleteBreak, refetch: fetchBreaks }
}
