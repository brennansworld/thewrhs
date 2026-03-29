import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

// ─── Button ───────────────────────────────────────────────────────────────────
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const base = 'inline-flex items-center justify-center gap-2 font-sans font-medium transition-all duration-default rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wrhs-accent disabled:opacity-40 disabled:cursor-not-allowed'

  const variants = {
    primary:     'bg-wrhs-accent text-wrhs-bg hover:bg-wrhs-accent/90',
    secondary:   'border border-wrhs-accent text-wrhs-accent hover:bg-wrhs-accent/10',
    ghost:       'text-wrhs-text2 hover:text-wrhs-text hover:bg-wrhs-surface2',
    destructive: 'border border-wrhs-red text-wrhs-red hover:bg-wrhs-red/10',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }

  return (
    <button
      disabled={disabled || loading}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {loading && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  )
}

// ─── Badge ────────────────────────────────────────────────────────────────────
interface BadgeProps {
  children: ReactNode
  variant?: 'accent' | 'blue' | 'gold' | 'red' | 'muted'
  className?: string
}

export function Badge({ children, variant = 'muted', className }: BadgeProps) {
  const variants = {
    accent: 'bg-wrhs-accent/10 text-wrhs-accent border-wrhs-accent/20',
    blue:   'bg-wrhs-blue/10 text-wrhs-blue border-wrhs-blue/20',
    gold:   'bg-wrhs-gold/10 text-wrhs-gold border-wrhs-gold/20',
    red:    'bg-wrhs-red/10 text-wrhs-red border-wrhs-red/20',
    muted:  'bg-wrhs-surface2 text-wrhs-muted border-wrhs-border',
  }

  return (
    <span className={cn(
      'inline-flex items-center font-mono text-[9px] tracking-widest uppercase px-2 py-0.5 rounded border',
      variants[variant],
      className
    )}>
      {children}
    </span>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} />
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
      {icon && (
        <div className="text-wrhs-border mb-4 text-5xl">{icon}</div>
      )}
      <h3 className="font-display text-xl tracking-widest text-wrhs-text2 mb-2">{title}</h3>
      <p className="text-sm text-wrhs-muted max-w-xs leading-relaxed mb-6">{description}</p>
      {action}
    </div>
  )
}

// ─── StatCard ─────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string
  value: string
  subvalue?: string
  trend?: 'up' | 'down' | 'neutral'
  className?: string
}

export function StatCard({ label, value, subvalue, trend, className }: StatCardProps) {
  return (
    <div className={cn(
      'bg-wrhs-surface border border-wrhs-border rounded-md p-5',
      className
    )}>
      <div className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted mb-3">
        {label}
      </div>
      <div className={cn(
        'font-display text-3xl tracking-wide',
        trend === 'up'   ? 'text-wrhs-gain' :
        trend === 'down' ? 'text-wrhs-loss' :
        'text-wrhs-text'
      )}>
        {value}
      </div>
      {subvalue && (
        <div className={cn(
          'font-mono text-xs mt-1',
          trend === 'up'   ? 'text-wrhs-gain' :
          trend === 'down' ? 'text-wrhs-loss' :
          'text-wrhs-muted'
        )}>
          {subvalue}
        </div>
      )}
    </div>
  )
}

// ─── Divider ──────────────────────────────────────────────────────────────────
export function Divider({ className }: { className?: string }) {
  return <div className={cn('border-t border-wrhs-border', className)} />
}

// ─── Input ────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  prefix?: string
}

export function Input({ label, error, prefix, className, id, ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 font-mono text-sm text-wrhs-muted pointer-events-none">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          className={cn(
            'w-full bg-wrhs-surface border rounded px-3 py-2.5 text-sm text-wrhs-text font-sans',
            'placeholder:text-wrhs-muted',
            'transition-colors duration-fast',
            'focus:outline-none focus:border-wrhs-accent focus:ring-1 focus:ring-wrhs-accent/20',
            error ? 'border-wrhs-red' : 'border-wrhs-border hover:border-wrhs-border2',
            prefix && 'pl-7',
            className
          )}
          {...props}
        />
      </div>
      {error && (
        <p className="font-mono text-[10px] text-wrhs-red">{error}</p>
      )}
    </div>
  )
}

// ─── Select ───────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

export function Select({ label, error, options, className, id, ...props }: SelectProps) {
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="font-mono text-[10px] tracking-widest uppercase text-wrhs-muted">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'w-full bg-wrhs-surface border rounded px-3 py-2.5 text-sm text-wrhs-text',
          'transition-colors duration-fast appearance-none',
          'focus:outline-none focus:border-wrhs-accent',
          error ? 'border-wrhs-red' : 'border-wrhs-border hover:border-wrhs-border2',
          className
        )}
        {...props}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && (
        <p className="font-mono text-[10px] text-wrhs-red">{error}</p>
      )}
    </div>
  )
}
