import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: string
  subtitle?: string
  action?: React.ReactNode
  className?: string
}

export function PageHeader({ title, subtitle, action, className }: PageHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between px-6 py-6 border-b border-wrhs-border', className)}>
      <div>
        <h1 className="font-display text-3xl tracking-widest text-wrhs-text">{title}</h1>
        {subtitle && (
          <p className="font-mono text-xs tracking-widest text-wrhs-muted uppercase mt-1">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}
