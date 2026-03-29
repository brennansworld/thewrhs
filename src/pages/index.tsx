// ─── CardDetailPage ───────────────────────────────────────────────────────────
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useComps } from '@/hooks/useComps'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, Button, Input, Skeleton, StatCard } from '@/components/ui'
import { formatCurrency, formatPnL, formatPercent, formatDate, computePnL, gradeDisplay, serialDisplay } from '@/lib/utils'
import type { CardRecord } from '@/types'
import { ArrowLeft, TrendingUp } from 'lucide-react'

export function CardDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [card, setCard] = useState<CardRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const { fetchComps, loading: compsLoading } = useComps()
  const [comps, setComps] = useState<ReturnType<typeof fetchComps> extends Promise<infer T> ? T : never>(null as never)

  useEffect(() => {
    if (!id) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(supabase as any).from('card_records').select('*').eq('id', id).single()
      .then(({ data }: { data: unknown }) => {
        setCard(data as CardRecord)
        setLoading(false)
      })
  }, [id])

  useEffect(() => {
    if (card) fetchComps(card).then(setComps)
  }, [card])

  if (loading) return <div className="p-6 space-y-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
  if (!card) return <div className="p-6 text-wrhs-muted">Card not found.</div>

  const { dollars: pnlDollars, percent: pnlPercent } = computePnL(card.cost_basis, card.current_value)

  return (
    <div className="min-h-screen">
      <PageHeader
        title={card.player_name.toUpperCase()}
        subtitle={`${card.year} ${card.set_name}`}
        action={
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft size={14} /> Back
          </Button>
        }
      />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Current Value" value={formatCurrency(card.current_value)} />
          <StatCard label="Cost Basis" value={formatCurrency(card.cost_basis)} />
          <StatCard label="P&L" value={formatPnL(pnlDollars)} subvalue={formatPercent(pnlPercent)} trend={pnlDollars !== null ? pnlDollars >= 0 ? 'up' : 'down' : 'neutral'} />
          <StatCard label="Added" value={formatDate(card.created_at)} />
        </div>

        {/* Card details */}
        <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-5">
          <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted mb-4">Card Details</div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
            {[
              ['Sport', card.sport], ['Team', card.team], ['Card #', card.card_number],
              ['Parallel', card.parallel_name],
              ['Serial', serialDisplay(card.serial_number, card.serial_total)],
              ['Auto', card.has_auto ? `${card.auto_type ?? ''}` : null],
              ['Relic', card.has_relic ? card.relic_type : null],
              ['Grade', gradeDisplay(card.grading_company, card.grade)],
              ['Cert #', card.cert_number],
              ['Raw Condition', card.condition_raw],
              ['Source', card.acquisition_source],
              ['Status', card.status],
            ].filter(([, v]) => v).map(([label, value]) => (
              <div key={label as string}>
                <div className="font-mono text-[10px] text-wrhs-muted">{label}</div>
                <div className="text-wrhs-text capitalize">{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Comps */}
        <div className="bg-wrhs-surface border border-wrhs-border rounded-md">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-wrhs-border">
            <TrendingUp size={14} className="text-wrhs-accent" />
            <span className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Recent Sales Comps</span>
          </div>
          <div className="p-5">
            {compsLoading ? <Skeleton className="h-20" /> :
             comps ? (
              <div className="space-y-3">
                {comps.is_limited_data && <p className="font-mono text-xs text-wrhs-gold">Limited comp data — treat as estimate.</p>}
                <div className="grid grid-cols-3 gap-4 text-center mb-4">
                  <div><div className="font-display text-xl text-wrhs-text">{formatCurrency(comps.price_low)}</div><div className="font-mono text-[9px] text-wrhs-muted">LOW</div></div>
                  <div><div className="font-display text-2xl text-wrhs-accent">{formatCurrency(comps.price_median)}</div><div className="font-mono text-[9px] text-wrhs-muted">MEDIAN</div></div>
                  <div><div className="font-display text-xl text-wrhs-text">{formatCurrency(comps.price_high)}</div><div className="font-mono text-[9px] text-wrhs-muted">HIGH</div></div>
                </div>
                <div className="space-y-1">
                  {[...comps.comps_graded, ...comps.comps_raw].slice(0, 8).map((comp, i) => (
                    <a key={i} href={comp.listing_url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-wrhs-surface2 transition-colors group">
                      <span className="font-mono text-xs text-wrhs-muted truncate max-w-xs">{comp.title}</span>
                      <span className="font-mono text-xs text-wrhs-text ml-4 flex-shrink-0">{formatCurrency(comp.sold_price)}</span>
                    </a>
                  ))}
                </div>
              </div>
            ) : <p className="font-mono text-xs text-wrhs-muted">No comp data available.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── BreaksPage ───────────────────────────────────────────────────────────────
import { useState as useBreakState } from 'react'
import { useBreaks } from '@/hooks/useBreaks'

export function BreaksPage() {
  const { breaks, loading, breakStats, addBreak } = useBreaks()
  const navigate = useNavigate()
  const [showForm, setShowForm] = useBreakState(false)
  const [form, setForm] = useBreakState({ product_name: '', break_date: new Date().toISOString().split('T')[0], total_cost: '', platform: '', notes: '' })
  const [saving, setSaving] = useBreakState(false)

  async function handleAdd() {
    setSaving(true)
    try {
      await addBreak({ ...form, total_cost: parseFloat(form.total_cost) || 0 })
      setShowForm(false)
      setForm({ product_name: '', break_date: new Date().toISOString().split('T')[0], total_cost: '', platform: '', notes: '' })
    } finally { setSaving(false) }
  }

  return (
    <div className="min-h-screen">
      <PageHeader title="BREAKS" subtitle={`${breakStats.total_breaks} logged`}
        action={<Button size="sm" onClick={() => setShowForm(true)}>+ Log Break</Button>} />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Invested" value={formatCurrency(breakStats.total_invested)} />
          <StatCard label="Total Value" value={formatCurrency(breakStats.total_value)} />
          <StatCard label="Total ROI" value={formatPnL(breakStats.total_roi)} trend={breakStats.total_roi >= 0 ? 'up' : 'down'} />
          <StatCard label="Avg ROI %" value={formatPercent(breakStats.avg_roi_percent)} trend={breakStats.avg_roi_percent >= 0 ? 'up' : 'down'} />
        </div>

        {showForm && (
          <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-5 space-y-4">
            <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Log New Break</div>
            <Input label="Product" value={form.product_name} onChange={e => setForm(p => ({ ...p, product_name: e.target.value }))} placeholder="e.g. 2024 Bowman Chrome Hobby" />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Date" type="date" value={form.break_date} onChange={e => setForm(p => ({ ...p, break_date: e.target.value }))} />
              <Input label="Total Cost" type="number" prefix="$" value={form.total_cost} onChange={e => setForm(p => ({ ...p, total_cost: e.target.value }))} />
            </div>
            <Input label="Platform" value={form.platform} onChange={e => setForm(p => ({ ...p, platform: e.target.value }))} placeholder="eBay Live, Whatnot..." />
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button onClick={handleAdd} loading={saving} disabled={!form.product_name || !form.total_cost}>Save Break</Button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-md" />)}</div>
        ) : breaks.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-4xl mb-4">📦</div>
            <div className="font-display text-xl tracking-widest text-wrhs-text2">NO BREAKS LOGGED</div>
            <p className="text-sm text-wrhs-muted mt-2">Log your first break to track ROI.</p>
          </div>
        ) : (
          <div className="bg-wrhs-surface border border-wrhs-border rounded-md divide-y divide-wrhs-border">
            {breaks.map(b => (
              <div key={b.id} onClick={() => navigate(`/breaks/${b.id}`)}
                className="flex items-center justify-between px-5 py-4 hover:bg-wrhs-surface2 cursor-pointer transition-colors">
                <div>
                  <div className="text-sm font-medium text-wrhs-text">{b.product_name}</div>
                  <div className="font-mono text-[10px] text-wrhs-muted">{b.break_date} · {b.card_count} cards · {b.platform}</div>
                </div>
                <div className="text-right">
                  <div className={`font-mono text-sm ${(b.roi_dollars ?? 0) >= 0 ? 'text-wrhs-gain' : 'text-wrhs-loss'}`}>{formatPnL(b.roi_dollars)}</div>
                  <div className="font-mono text-[10px] text-wrhs-muted">Cost: {formatCurrency(b.total_cost)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── BreakDetailPage ──────────────────────────────────────────────────────────
export function BreakDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { breaks } = useBreaks()
  const breakRecord = breaks.find(b => b.id === id)

  if (!breakRecord) return <div className="p-6 text-wrhs-muted">Break not found.</div>

  return (
    <div className="min-h-screen">
      <PageHeader title={breakRecord.product_name.toUpperCase()} subtitle={`${breakRecord.break_date} · ${breakRecord.card_count} cards`}
        action={<Button variant="ghost" size="sm" onClick={() => navigate(-1)}><ArrowLeft size={14} /> Back</Button>} />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Cost" value={formatCurrency(breakRecord.total_cost)} />
          <StatCard label="Total Value" value={formatCurrency(breakRecord.total_value)} />
          <StatCard label="ROI" value={formatPnL(breakRecord.roi_dollars)} trend={(breakRecord.roi_dollars ?? 0) >= 0 ? 'up' : 'down'} subvalue={formatPercent(breakRecord.roi_percent)} />
          <StatCard label="Cards Hit" value={breakRecord.card_count.toString()} />
        </div>
        <div className="bg-wrhs-surface border border-wrhs-border rounded-md divide-y divide-wrhs-border">
          {breakRecord.cards.map(card => (
            <div key={card.id} onClick={() => navigate(`/collection/${card.id}`)}
              className="flex items-center justify-between px-5 py-3 hover:bg-wrhs-surface2 cursor-pointer transition-colors">
              <div>
                <div className="text-sm text-wrhs-text">{card.player_name}</div>
                <div className="font-mono text-[10px] text-wrhs-muted">{card.year} {card.set_name}</div>
              </div>
              <div className="font-mono text-sm text-wrhs-text">{formatCurrency(card.current_value)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── SettingsPage ─────────────────────────────────────────────────────────────
import { useAuth as useSettingsAuth } from '@/hooks/useAuth'

export function SettingsPage() {
  const { profile, signOut } = useSettingsAuth()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen">
      <PageHeader title="SETTINGS" />
      <div className="p-6 max-w-xl space-y-6">
        {/* Account */}
        <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-5 space-y-3">
          <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Account</div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-wrhs-text2">Subscription</span>
            <Badge variant={profile?.subscription_tier === 'elite' ? 'gold' : profile?.subscription_tier === 'pro' ? 'accent' : 'muted'}>
              {profile?.subscription_tier ?? 'free'}
            </Badge>
          </div>
        </div>

        {/* Upgrade CTA */}
        {profile?.subscription_tier === 'free' && (
          <div className="bg-wrhs-accent/5 border border-wrhs-accent/20 rounded-md p-5 space-y-4">
            <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-accent">Upgrade</div>
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-lg tracking-widest text-wrhs-text">PRO</div>
                  <div className="text-xs text-wrhs-muted">Unlimited cards · AI insights · Trend data · Price alerts</div>
                </div>
                <Button size="sm" variant="secondary">$15/mo</Button>
              </div>
              <div className="border-t border-wrhs-border pt-3 flex items-start justify-between">
                <div>
                  <div className="font-display text-lg tracking-widest text-wrhs-text">ELITE</div>
                  <div className="text-xs text-wrhs-muted">Everything in Pro · Break ROI · Grade arbitrage</div>
                </div>
                <Button size="sm">$30/mo</Button>
              </div>
            </div>
          </div>
        )}

        {/* Sign out */}
        <Button variant="destructive" onClick={async () => { await signOut(); navigate('/login') }} className="w-full">
          Sign Out
        </Button>
      </div>
    </div>
  )
}

// ─── LoginPage ────────────────────────────────────────────────────────────────
import { supabase as authSupabase } from '@/lib/supabase'
import { Link } from 'react-router-dom'

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin() {
    setLoading(true); setError(null)
    const { error } = await authSupabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false) }
    else navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-wrhs-bg flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <div className="font-display text-4xl tracking-widest text-wrhs-text">THE <span className="text-wrhs-accent">WRHS</span></div>
          <div className="font-mono text-xs text-wrhs-muted tracking-widest mt-2">SIGN IN TO YOUR ACCOUNT</div>
        </div>
        <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-6 space-y-4">
          {error && <div className="bg-wrhs-red/10 border border-wrhs-red/20 rounded p-3 font-mono text-xs text-wrhs-red">{error}</div>}
          <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
          <Button onClick={handleLogin} loading={loading} disabled={!email || !password} className="w-full">Sign In</Button>
        </div>
        <div className="text-center space-y-2">
          <Link to="/reset-password" className="font-mono text-xs text-wrhs-muted hover:text-wrhs-text transition-colors block">Forgot password?</Link>
          <Link to="/signup" className="font-mono text-xs text-wrhs-muted hover:text-wrhs-text transition-colors block">No account? Sign up →</Link>
        </div>
      </div>
    </div>
  )
}

// ─── SignupPage ───────────────────────────────────────────────────────────────
export function SignupPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSignup() {
    setLoading(true); setError(null)
    const { error } = await authSupabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/dashboard` } })
    if (error) { setError(error.message); setLoading(false) }
    else navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-wrhs-bg flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <div className="font-display text-4xl tracking-widest text-wrhs-text">THE <span className="text-wrhs-accent">WRHS</span></div>
          <div className="font-mono text-xs text-wrhs-muted tracking-widest mt-2">CREATE YOUR ACCOUNT</div>
        </div>
        <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-6 space-y-4">
          {error && <div className="bg-wrhs-red/10 border border-wrhs-red/20 rounded p-3 font-mono text-xs text-wrhs-red">{error}</div>}
          <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
          <Button onClick={handleSignup} loading={loading} disabled={!email || !password} className="w-full">Create Account</Button>
        </div>
        <div className="text-center">
          <Link to="/login" className="font-mono text-xs text-wrhs-muted hover:text-wrhs-text transition-colors">Already have an account? Sign in →</Link>
        </div>
      </div>
    </div>
  )
}

// ─── ResetPasswordPage ────────────────────────────────────────────────────────
export function ResetPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleReset() {
    setLoading(true)
    await authSupabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/settings` })
    setSent(true); setLoading(false)
  }

  return (
    <div className="min-h-screen bg-wrhs-bg flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <div className="font-display text-4xl tracking-widest text-wrhs-text">THE <span className="text-wrhs-accent">WRHS</span></div>
        </div>
        <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-6 space-y-4">
          {sent ? (
            <div className="text-center py-4">
              <div className="font-mono text-xs text-wrhs-accent">Check your email for a reset link.</div>
            </div>
          ) : (
            <>
              <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Reset Password</div>
              <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
              <Button onClick={handleReset} loading={loading} disabled={!email} className="w-full">Send Reset Link</Button>
            </>
          )}
        </div>
        <div className="text-center">
          <Link to="/login" className="font-mono text-xs text-wrhs-muted hover:text-wrhs-text transition-colors">← Back to login</Link>
        </div>
      </div>
    </div>
  )
}

// ─── LandingPage ──────────────────────────────────────────────────────────────
export function LandingPage() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-wrhs-bg flex flex-col items-center justify-center p-8 text-center">
      <div className="max-w-2xl space-y-8 animate-fade-up">
        <div className="font-display text-7xl tracking-widest text-wrhs-text">
          THE <span className="text-wrhs-accent">WRHS</span>
        </div>
        <p className="font-mono text-sm text-wrhs-muted tracking-wider leading-relaxed">
          Collectibles intelligence for serious collectors, flippers, and breakers.<br />
          Track your collection. Know your P&L. Flip smarter.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Button onClick={() => navigate('/signup')} size="lg">Get Started Free</Button>
          <Button onClick={() => navigate('/login')} variant="ghost" size="lg">Sign In</Button>
        </div>
        <div className="flex items-center justify-center gap-8 pt-4">
          {['Card Scan & AI ID', 'Live eBay Comps', 'P&L Tracking', 'Break ROI'].map(feat => (
            <div key={feat} className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">{feat}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
