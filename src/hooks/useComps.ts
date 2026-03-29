import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { cardFingerprint } from '@/lib/utils'
import type { CompsResult, CardRecord } from '@/types'

const CACHE_TTL_MS = 4 * 60 * 60 * 1000

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string) => (supabase as any).from(table)

export function useComps() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchComps = useCallback(async (card: Partial<CardRecord>): Promise<CompsResult | null> => {
    if (!card.player_name || !card.year || !card.set_name) return null

    const fingerprint = cardFingerprint({
      player_name:     card.player_name,
      year:            card.year,
      set_name:        card.set_name,
      parallel_name:   card.parallel_name,
      is_graded:       card.is_graded,
      grading_company: card.grading_company,
      grade:           card.grade,
    })

    setLoading(true)
    setError(null)

    try {
      // Check cache
      const { data: cached } = await db('comp_cache')
        .select('*')
        .eq('card_fingerprint', fingerprint)
        .gt('expires_at', new Date().toISOString())
        .single()

      if (cached?.comps_json) return cached.comps_json as CompsResult

      // Fetch from Edge Function
      const { data, error: fnError } = await supabase.functions.invoke<CompsResult>('ebay-comps', {
        body: {
          player_name:     card.player_name,
          year:            card.year,
          set_name:        card.set_name,
          card_number:     card.card_number,
          parallel_name:   card.parallel_name,
          is_numbered:     card.is_numbered,
          serial_total:    card.serial_total,
          is_graded:       card.is_graded,
          grading_company: card.grading_company,
          grade:           card.grade,
        },
      })

      if (fnError) throw fnError
      if (!data) throw new Error('No comp data returned')

      const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString()
      await db('comp_cache').upsert({
        card_fingerprint: fingerprint,
        comps_json:       data,
        fetched_at:       new Date().toISOString(),
        expires_at:       expiresAt,
      })

      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch comps')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return { fetchComps, loading, error }
}
