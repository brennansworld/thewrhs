const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CompRequest {
  player_name: string
  year: number
  set_name: string
  card_number?: string | null
  parallel_name?: string | null
  is_numbered?: boolean
  serial_total?: number | null
  is_graded?: boolean
  grading_company?: string | null
  grade?: number | null
}

function buildSearchQuery(params: CompRequest): string {
  const parts: string[] = [
    params.player_name,
    params.year.toString(),
    params.set_name,
  ]
  if (params.card_number) parts.push(`#${params.card_number}`)
  if (params.parallel_name) parts.push(params.parallel_name)
  if (params.is_numbered && params.serial_total) parts.push(`/${params.serial_total}`)
  if (params.is_graded && params.grading_company && params.grade) {
    parts.push(`${params.grading_company} ${params.grade}`)
  }
  return parts.join(' ')
}

function extractPrice(priceObj: Record<string, unknown>): number {
  return parseFloat((priceObj?.value as string) ?? '0')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const params: CompRequest = await req.json()

    if (!params.player_name || !params.year || !params.set_name) {
      return new Response(
        JSON.stringify({ error: 'player_name, year, and set_name are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const appId = Deno.env.get('EBAY_APP_ID')
    if (!appId) throw new Error('EBAY_APP_ID not configured')

    const query = buildSearchQuery(params)
    const fingerprint = `${params.player_name}::${params.year}::${params.set_name}::${params.parallel_name ?? 'base'}::${params.is_graded ? `${params.grading_company}-${params.grade}` : 'raw'}`

    // eBay Browse API — completed/sold items
    const url = new URL('https://api.ebay.com/buy/browse/v1/item_summary/search')
    url.searchParams.set('q', query)
    url.searchParams.set('filter', 'buyingOptions:{FIXED_PRICE},soldItems:true,conditionIds:{1000|1500|2000|2500|3000}')
    url.searchParams.set('sort', 'endTimeNewest')
    url.searchParams.set('limit', '20')

    // Get OAuth token
    const tokenRes = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(`${appId}:${Deno.env.get('EBAY_CERT_ID')}`)}`,
      },
      body: 'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope',
    })

    const tokenData = await tokenRes.json() as { access_token: string }
    const token = tokenData.access_token

    const searchRes = await fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
      },
    })

    const searchData = await searchRes.json() as {
      itemSummaries?: Array<{
        title: string
        price: Record<string, unknown>
        itemEndDate?: string
        itemWebUrl: string
        condition?: string
      }>
    }

    const items = searchData.itemSummaries ?? []

    // Separate graded vs raw
    const gradedKeywords = ['psa', 'bgs', 'sgc', 'cgc', 'hga']
    const compsGraded = items
      .filter(i => gradedKeywords.some(k => i.title.toLowerCase().includes(k)))
      .map(i => ({
        title:      i.title,
        sold_price: extractPrice(i.price),
        sold_date:  i.itemEndDate ?? new Date().toISOString(),
        listing_url: i.itemWebUrl,
        condition:  i.condition ?? null,
        is_graded:  true,
      }))

    const compsRaw = items
      .filter(i => !gradedKeywords.some(k => i.title.toLowerCase().includes(k)))
      .map(i => ({
        title:      i.title,
        sold_price: extractPrice(i.price),
        sold_date:  i.itemEndDate ?? new Date().toISOString(),
        listing_url: i.itemWebUrl,
        condition:  i.condition ?? null,
        is_graded:  false,
      }))

    const allPrices = items.map(i => extractPrice(i.price)).filter(p => p > 0).sort((a, b) => a - b)
    const priceMedian = allPrices.length > 0
      ? allPrices[Math.floor(allPrices.length / 2)]
      : null

    const result = {
      card_fingerprint: fingerprint,
      comps_raw:        compsRaw,
      comps_graded:     compsGraded,
      price_low:        allPrices[0] ?? null,
      price_median:     priceMedian,
      price_high:       allPrices[allPrices.length - 1] ?? null,
      comp_count:       items.length,
      fetched_at:       new Date().toISOString(),
      is_limited_data:  items.length < 3,
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('ebay-comps error:', err)
    return new Response(
      JSON.stringify({ error: 'Failed to fetch comps', details: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
