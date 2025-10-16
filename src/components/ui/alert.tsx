import type { ReactNode } from 'react'

import { AlertTriangle } from 'lucide-react'

import { cn } from '../../utils/cn'

interface AlertProps {
  title?: ReactNode
  description?: ReactNode
  variant?: 'warning' | 'error' | 'info'
  className?: string
}

const variants: Record<NonNullable<AlertProps['variant']>, string> = {
  warning: 'border-amber-500/40 bg-amber-500/10 text-amber-100',
  error: 'border-red-500/40 bg-red-500/10 text-red-100',
  info: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-100',
}

export function Alert({ title, description, variant = 'info', className }: AlertProps) {
  return (
    <div className={cn('flex items-start gap-3 rounded-lg border px-4 py-3', variants[variant], className)}>
      <AlertTriangle className="mt-1 h-5 w-5 shrink-0" />
      <div>
        {title ? <p className="text-sm font-semibold">{title}</p> : null}
        {description ? <p className="mt-1 text-sm opacity-90">{description}</p> : null}
      </div>
    </div>
  )
}


