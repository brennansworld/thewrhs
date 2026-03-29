import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { scanCard } from '@/services/claudeCardId'
import { useComps } from '@/hooks/useComps'
import { useCollection } from '@/hooks/useCollection'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, Input, Select } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'
import { Camera, Upload, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react'
import type { ClaudeCardIdResult, CompsResult, Sport, CardStatus, AcquisitionSource, GradingCompany } from '@/types'

type ScanStep = 'capture' | 'confirm' | 'checklist' | 'condition' | 'financial' | 'done'

interface CardForm {
  player_name: string; year: string; set_name: string; card_number: string
  team: string; sport: Sport; parallel_name: string; is_numbered: boolean
  serial_number: string; serial_total: string; has_auto: boolean
  auto_type: 'on-card' | 'sticker' | ''; has_relic: boolean; relic_type: string
  is_graded: boolean; grading_company: string; grade: string
  cert_number: string; condition_raw: string; cost_basis: string
  acquisition_source: AcquisitionSource; status: CardStatus
}

const INITIAL_FORM: CardForm = {
  player_name: '', year: '', set_name: '', card_number: '', team: '', sport: 'baseball',
  parallel_name: '', is_numbered: false, serial_number: '', serial_total: '',
  has_auto: false, auto_type: '', has_relic: false, relic_type: '',
  is_graded: false, grading_company: '', grade: '', cert_number: '', condition_raw: '',
  cost_basis: '', acquisition_source: 'other', status: 'holding',
}

export function ScanPage() {
  const [step, setStep] = useState<ScanStep>('capture')
  const [form, setForm] = useState<CardForm>(INITIAL_FORM)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [scanLoading, setScanLoading] = useState(false)
  const [scanWarning, setScanWarning] = useState<string | null>(null)
  const [compsResult, setCompsResult] = useState<CompsResult | null>(null)
  const [saving, setSaving] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { fetchComps } = useComps()
  const { addCard } = useCollection()

  const handleFile = useCallback((file: File) => {
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }, [])

  const handleScan = async () => {
    if (!imageFile) return
    setScanLoading(true)
    setScanWarning(null)
    const result = await scanCard(imageFile)
    if (result.status === 'failed' || !result.data) {
      setScanWarning(result.message ?? 'Scan failed')
      setScanLoading(false)
      setStep('confirm')
      return
    }
    if (result.status === 'low-confidence') setScanWarning(result.message)
    const d = result.data as ClaudeCardIdResult
    setForm(prev => ({
      ...prev,
      player_name: d.player_name ?? '', year: d.year?.toString() ?? '',
      set_name: d.set_name ?? '', card_number: d.card_number ?? '',
      team: d.team ?? '', sport: d.sport ?? 'baseball',
    }))
    setScanLoading(false)
    setStep('confirm')
  }

  const handleToFinancial = async () => {
    setStep('financial')
    const comps = await fetchComps({
      player_name: form.player_name, year: parseInt(form.year), set_name: form.set_name,
      parallel_name: form.parallel_name || null, is_graded: form.is_graded,
      grading_company: (form.grading_company as GradingCompany) || null,
      grade: form.grade ? parseFloat(form.grade) : null,
    })
    setCompsResult(comps)
  }

  const handleSaveCard = async () => {
    setSaving(true)
    try {
      await addCard({
        player_name: form.player_name, year: parseInt(form.year),
        set_name: form.set_name, card_number: form.card_number || null,
        team: form.team || null, sport: form.sport,
        parallel_name: form.parallel_name || null, is_numbered: form.is_numbered,
        serial_number: form.is_numbered && form.serial_number ? parseInt(form.serial_number) : null,
        serial_total: form.is_numbered && form.serial_total ? parseInt(form.serial_total) : null,
        has_auto: form.has_auto,
        auto_type: form.has_auto && form.auto_type ? (form.auto_type as 'on-card' | 'sticker') : null,
        has_relic: form.has_relic,
        relic_type: form.has_relic && form.relic_type ? (form.relic_type as never) : null,
        is_graded: form.is_graded,
        grading_company: form.is_graded && form.grading_company ? (form.grading_company as GradingCompany) : null,
        grade: form.is_graded && form.grade ? parseFloat(form.grade) : null,
        cert_number: form.is_graded && form.cert_number ? form.cert_number : null,
        condition_raw: !form.is_graded && form.condition_raw ? (form.condition_raw as never) : null,
        cost_basis: parseFloat(form.cost_basis) || 0,
        acquisition_date: new Date().toISOString().split('T')[0],
        acquisition_source: form.acquisition_source,
        current_value: compsResult?.price_median ?? null,
        value_updated_at: compsResult ? new Date().toISOString() : null,
        status: form.status, image_url: null, notes: null, break_id: null,
      })
      setStep('done')
    } catch (err) {
      console.error('Failed to save card:', err)
    } finally {
      setSaving(false)
    }
  }

  const resetScan = () => { setForm(INITIAL_FORM); setImagePreview(null); setImageFile(null); setCompsResult(null); setStep('capture') }

  return (
    <div className="min-h-screen">
      <PageHeader title="SCAN CARD" subtitle={`Step ${['capture','confirm','checklist','condition','financial','done'].indexOf(step) + 1} of 6`} />
      <div className="max-w-xl mx-auto p-6 space-y-6">

        {/* ── Capture ── */}
        {step === 'capture' && (
          <div className="space-y-4">
            {!imagePreview ? (
              <div onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-wrhs-border hover:border-wrhs-accent/40 rounded-md p-12 flex flex-col items-center gap-4 cursor-pointer transition-colors duration-default">
                <Camera size={40} className="text-wrhs-muted" />
                <div className="text-center">
                  <div className="text-sm font-medium text-wrhs-text">Take a photo or upload</div>
                  <div className="font-mono text-xs text-wrhs-muted mt-1">JPG, PNG, WebP · Max 10MB</div>
                </div>
                <Button variant="secondary" size="sm"><Upload size={14} /> Choose Image</Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-md overflow-hidden border border-wrhs-border">
                  <img src={imagePreview} alt="Card scan" className="w-full object-contain max-h-80" />
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => { setImagePreview(null); setImageFile(null) }}>Retake</Button>
                  <Button onClick={handleScan} loading={scanLoading} className="flex-1">
                    {scanLoading ? 'Identifying...' : 'Identify Card'}
                  </Button>
                </div>
              </div>
            )}
            <button onClick={() => setStep('confirm')} className="w-full text-center font-mono text-xs text-wrhs-muted hover:text-wrhs-text transition-colors py-2">
              Enter manually instead →
            </button>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
              onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]) }} />
          </div>
        )}

        {/* ── Confirm ── */}
        {step === 'confirm' && (
          <div className="space-y-4">
            {scanWarning && (
              <div className="flex items-start gap-3 bg-wrhs-gold/10 border border-wrhs-gold/20 rounded p-3">
                <AlertTriangle size={14} className="text-wrhs-gold mt-0.5 flex-shrink-0" />
                <p className="font-mono text-xs text-wrhs-gold">{scanWarning}</p>
              </div>
            )}
            <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-5 space-y-4">
              <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Confirm Card Info</div>
              <Input label="Player Name" value={form.player_name} onChange={e => setForm(p => ({ ...p, player_name: e.target.value }))} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Year" type="number" value={form.year} onChange={e => setForm(p => ({ ...p, year: e.target.value }))} />
                <Input label="Card #" value={form.card_number} onChange={e => setForm(p => ({ ...p, card_number: e.target.value }))} />
              </div>
              <Input label="Set Name" value={form.set_name} onChange={e => setForm(p => ({ ...p, set_name: e.target.value }))} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Team" value={form.team} onChange={e => setForm(p => ({ ...p, team: e.target.value }))} />
                <Select label="Sport" value={form.sport} onChange={e => setForm(p => ({ ...p, sport: e.target.value as Sport }))}
                  options={[{value:'baseball',label:'Baseball'},{value:'basketball',label:'Basketball'},{value:'football',label:'Football'},{value:'hockey',label:'Hockey'},{value:'soccer',label:'Soccer'},{value:'other',label:'Other'}]} />
              </div>
            </div>
            <Button onClick={() => setStep('checklist')} className="w-full" disabled={!form.player_name || !form.year || !form.set_name}>
              Confirm & Continue <ChevronRight size={14} />
            </Button>
          </div>
        )}

        {/* ── Checklist ── */}
        {step === 'checklist' && (
          <div className="space-y-4">
            <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-5 space-y-5">
              <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Card Variants</div>
              <Input label="Parallel / Color (blank if base)" value={form.parallel_name} onChange={e => setForm(p => ({ ...p, parallel_name: e.target.value }))} placeholder="e.g. Gold Refractor" />
              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                  <input type="checkbox" checked={form.is_numbered} onChange={e => setForm(p => ({ ...p, is_numbered: e.target.checked }))} className="w-4 h-4 accent-wrhs-accent" />
                  <span className="text-sm text-wrhs-text">Card is serial numbered</span>
                </label>
                {form.is_numbered && (
                  <div className="grid grid-cols-2 gap-3 pl-7">
                    <Input label="Card # (e.g. 47)" type="number" value={form.serial_number} onChange={e => setForm(p => ({ ...p, serial_number: e.target.value }))} />
                    <Input label="Total (e.g. 150)" type="number" value={form.serial_total} onChange={e => setForm(p => ({ ...p, serial_total: e.target.value }))} />
                  </div>
                )}
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                  <input type="checkbox" checked={form.has_auto} onChange={e => setForm(p => ({ ...p, has_auto: e.target.checked }))} className="w-4 h-4 accent-wrhs-accent" />
                  <span className="text-sm text-wrhs-text">Autograph present</span>
                </label>
                {form.has_auto && (
                  <Select label="Auto Type" value={form.auto_type}
                    onChange={e => setForm(p => ({ ...p, auto_type: e.target.value as 'on-card' | 'sticker' }))}
                    options={[{value:'on-card',label:'On-Card'},{value:'sticker',label:'Sticker'}]} className="ml-7" />
                )}
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                  <input type="checkbox" checked={form.has_relic} onChange={e => setForm(p => ({ ...p, has_relic: e.target.checked }))} className="w-4 h-4 accent-wrhs-accent" />
                  <span className="text-sm text-wrhs-text">Relic / memorabilia embedded</span>
                </label>
                {form.has_relic && (
                  <Select label="Relic Type" value={form.relic_type} onChange={e => setForm(p => ({ ...p, relic_type: e.target.value }))}
                    options={[{value:'jersey',label:'Jersey'},{value:'patch',label:'Patch'},{value:'logo',label:'Logo'},{value:'laundry-tag',label:'Laundry Tag'},{value:'bat',label:'Bat'},{value:'other',label:'Other'}]}
                    className="ml-7" />
                )}
              </div>
            </div>
            <Button onClick={() => setStep('condition')} className="w-full">Continue <ChevronRight size={14} /></Button>
          </div>
        )}

        {/* ── Condition ── */}
        {step === 'condition' && (
          <div className="space-y-4">
            <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-5 space-y-5">
              <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Condition</div>
              <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                <input type="checkbox" checked={form.is_graded} onChange={e => setForm(p => ({ ...p, is_graded: e.target.checked }))} className="w-4 h-4 accent-wrhs-accent" />
                <span className="text-sm text-wrhs-text">Professionally graded</span>
              </label>
              {form.is_graded ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Select label="Grading Company" value={form.grading_company} onChange={e => setForm(p => ({ ...p, grading_company: e.target.value }))}
                      options={[{value:'',label:'Select...'},{value:'PSA',label:'PSA'},{value:'BGS',label:'BGS/Beckett'},{value:'SGC',label:'SGC'},{value:'CSG',label:'CSG'},{value:'HGA',label:'HGA'},{value:'other',label:'Other'}]} />
                    <Input label="Grade" type="number" step="0.5" value={form.grade} onChange={e => setForm(p => ({ ...p, grade: e.target.value }))} placeholder="9, 9.5, 10" />
                  </div>
                  <Input label="Cert # (optional)" value={form.cert_number} onChange={e => setForm(p => ({ ...p, cert_number: e.target.value }))} />
                </div>
              ) : (
                <Select label="Raw Condition" value={form.condition_raw} onChange={e => setForm(p => ({ ...p, condition_raw: e.target.value }))}
                  options={[{value:'',label:'Select...'},{value:'mint',label:'Mint'},{value:'near-mint',label:'Near Mint'},{value:'excellent',label:'Excellent'},{value:'very-good',label:'Very Good'},{value:'good',label:'Good'},{value:'poor',label:'Poor'}]} />
              )}
            </div>
            <Button onClick={handleToFinancial} className="w-full">Continue <ChevronRight size={14} /></Button>
          </div>
        )}

        {/* ── Financial ── */}
        {step === 'financial' && (
          <div className="space-y-4">
            {compsResult && (
              <div className="bg-wrhs-accent/5 border border-wrhs-accent/20 rounded-md p-4">
                <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-accent mb-3">
                  {compsResult.is_limited_data ? '⚠ Limited Comp Data' : 'Recent eBay Sales'}
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div><div className="font-display text-lg text-wrhs-text">{formatCurrency(compsResult.price_low)}</div><div className="font-mono text-[9px] text-wrhs-muted">LOW</div></div>
                  <div><div className="font-display text-2xl text-wrhs-accent">{formatCurrency(compsResult.price_median)}</div><div className="font-mono text-[9px] text-wrhs-muted">MEDIAN</div></div>
                  <div><div className="font-display text-lg text-wrhs-text">{formatCurrency(compsResult.price_high)}</div><div className="font-mono text-[9px] text-wrhs-muted">HIGH</div></div>
                </div>
                <div className="font-mono text-[9px] text-wrhs-muted text-center mt-2">Based on {compsResult.comp_count} recent sales</div>
              </div>
            )}
            <div className="bg-wrhs-surface border border-wrhs-border rounded-md p-5 space-y-4">
              <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">Acquisition Info</div>
              <Input label="What did you pay?" type="number" step="0.01" prefix="$" value={form.cost_basis} onChange={e => setForm(p => ({ ...p, cost_basis: e.target.value }))} placeholder="0.00" />
              <Select label="Source" value={form.acquisition_source} onChange={e => setForm(p => ({ ...p, acquisition_source: e.target.value as AcquisitionSource }))}
                options={[{value:'ebay',label:'eBay'},{value:'break',label:'Break'},{value:'lcs',label:'Local Card Shop'},{value:'trade',label:'Trade'},{value:'personal',label:'Personal'},{value:'other',label:'Other'}]} />
              <Select label="Status" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value as CardStatus }))}
                options={[{value:'holding',label:'Holding'},{value:'watch',label:'Watching'},{value:'ready-to-sell',label:'Ready to Sell'}]} />
            </div>
            <Button onClick={handleSaveCard} loading={saving} className="w-full" disabled={!form.cost_basis}>Add to Collection</Button>
          </div>
        )}

        {/* ── Done ── */}
        {step === 'done' && (
          <div className="text-center py-12 space-y-6">
            <CheckCircle2 size={48} className="text-wrhs-accent mx-auto" />
            <div>
              <div className="font-display text-2xl tracking-widest text-wrhs-text">CARD ADDED</div>
              <div className="font-mono text-xs text-wrhs-muted mt-1">{form.player_name} · {form.year} {form.set_name}</div>
            </div>
            <div className="flex gap-3 justify-center">
              <Button variant="secondary" onClick={resetScan}>Scan Another</Button>
              <Button onClick={() => navigate('/collection')}>View Collection</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
