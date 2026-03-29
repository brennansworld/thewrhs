import Anthropic from 'npm:@anthropic-ai/sdk@0.27.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { image_base64, image_type } = await req.json()

    if (!image_base64 || !image_type) {
      return new Response(
        JSON.stringify({ error: 'image_base64 and image_type are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const client = new Anthropic({
      apiKey: Deno.env.get('ANTHROPIC_API_KEY'),
    })

    const response = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 500,
      system: `You are a sports card identification expert with deep knowledge of all major trading card sets, manufacturers, and variations. Analyze the provided card image and return ONLY a valid JSON object with no additional text, markdown, or explanation.

Required JSON structure:
{
  "player_name": string | null,
  "year": number | null,
  "set_name": string | null,
  "card_number": string | null,
  "team": string | null,
  "sport": "baseball" | "basketball" | "football" | "hockey" | "soccer" | "other" | null,
  "confidence_score": number
}

Rules:
- confidence_score must be between 0 and 1
- Return null for any field you cannot determine with reasonable confidence
- card_number should include any prefix (e.g. "RC-12", "BCP-45")
- set_name should be the official set name (e.g. "Bowman Chrome", "Topps Stadium Club")
- Do NOT include parallel, auto, or relic information — base card identification only
- Return ONLY the JSON object, nothing else`,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: image_type as 'image/jpeg' | 'image/png' | 'image/webp',
                data: image_base64,
              },
            },
            {
              type: 'text',
              text: 'Identify this sports card.',
            },
          ],
        },
      ],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text : ''

    // Safely parse JSON — strip any accidental markdown fences
    const clean = text.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('claude-card-id error:', err)
    return new Response(
      JSON.stringify({ error: 'Card identification failed', details: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
