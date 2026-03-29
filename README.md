# The WRHS — Collectibles Intelligence Platform

Collectibles intelligence for serious collectors, flippers, and breakers.

## Stack
- **Frontend** — React 18 + Vite + TypeScript + Tailwind CSS
- **Backend** — Supabase (Postgres + Auth + Storage + Edge Functions)
- **AI** — Anthropic Claude API (vision + insights)
- **Market Data** — eBay Browse API
- **Payments** — Stripe
- **Hosting** — Vercel

---

## Setup

### 1. Clone & install
```bash
git clone https://github.com/brennansworld/thewrhs.git
cd thewrhs
npm install
```

### 2. Environment variables
```bash
cp .env.example .env.local
```
Fill in `.env.local` with your actual keys (never commit this file):
- `VITE_SUPABASE_URL` — from Supabase Project Settings → API
- `VITE_SUPABASE_ANON_KEY` — from Supabase Project Settings → API (legacy anon key)
- `VITE_STRIPE_PUBLIC_KEY` — from Stripe Dashboard
- `ANTHROPIC_API_KEY` — from Anthropic Console (Edge Functions only)
- `STRIPE_SECRET_KEY` — from Stripe Dashboard (Edge Functions only)
- `STRIPE_WEBHOOK_SECRET` — from Stripe webhook config (Edge Functions only)
- `EBAY_APP_ID` — from eBay Developer Portal
- `EBAY_CERT_ID` — from eBay Developer Portal

### 3. Database setup
1. Go to your Supabase project → SQL Editor
2. Copy the contents of `supabase/migrations/001_initial_schema.sql`
3. Paste and run it — this creates all tables, RLS policies, and triggers

### 4. Deploy Edge Functions
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref qapvtdpxyqsciihhpcyk

# Set Edge Function secrets
supabase secrets set ANTHROPIC_API_KEY=your_key
supabase secrets set STRIPE_SECRET_KEY=your_key
supabase secrets set STRIPE_WEBHOOK_SECRET=your_key
supabase secrets set EBAY_APP_ID=your_id
supabase secrets set EBAY_CERT_ID=your_id

# Deploy all functions
supabase functions deploy claude-card-id
supabase functions deploy ebay-comps
supabase functions deploy stripe-webhook
```

### 5. Run locally
```bash
npm run dev
# Opens at http://localhost:3000
```

---

## Connecting to Lovable

1. Push this repo to GitHub: `github.com/brennansworld/thewrhs`
2. In Lovable, click **Import from GitHub**
3. Select the `thewrhs` repo
4. Lovable will pick up the existing structure
5. All styling and UI iteration happens in Lovable from this point
6. Logic changes (hooks, services, Edge Functions) come back to Claude

---

## Project Structure
```
src/
├── components/
│   ├── ui/          — Button, Badge, Input, Skeleton, StatCard
│   ├── layout/      — AppShell (sidebar + bottom nav), PageHeader
│   ├── cards/       — Card components (add as needed in Lovable)
│   ├── dashboard/   — Dashboard-specific components
│   ├── scan/        — Scan flow components
│   └── breaks/      — Break tracker components
├── pages/
│   ├── DashboardPage.tsx
│   ├── CollectionPage.tsx
│   ├── ScanPage.tsx
│   └── index.tsx    — All other pages
├── hooks/
│   ├── useAuth.tsx
│   ├── useCollection.ts
│   ├── useComps.ts
│   └── useBreaks.ts
├── lib/
│   ├── supabase.ts
│   ├── utils.ts
│   └── database.types.ts
├── services/
│   └── claudeCardId.ts
├── types/
│   └── index.ts
└── styles/
    └── globals.css
supabase/
├── functions/
│   ├── claude-card-id/
│   ├── ebay-comps/
│   └── stripe-webhook/
└── migrations/
    └── 001_initial_schema.sql
```

---

## Pre-Launch Checklist
See `GUIDELINES.md` (the build guidelines document) for the complete 22-point pre-launch checklist.

---

## Subscription Tiers
| Feature | Free | Pro ($15-20/mo) | Elite ($30-40/mo) |
|---|---|---|---|
| Cards tracked | 50 | Unlimited | Unlimited |
| Card scan + AI ID | ✓ | ✓ | ✓ |
| eBay comp pull | ✓ | ✓ | ✓ |
| Portfolio P&L | ✓ | ✓ | ✓ |
| AI insights | ✗ | ✓ | ✓ |
| Trend velocity | ✗ | ✓ | ✓ |
| Break ROI tracker | ✗ | ✗ | ✓ |
| Grade arbitrage | ✗ | ✗ | ✓ |
