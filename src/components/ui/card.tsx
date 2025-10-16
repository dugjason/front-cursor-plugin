import type { HTMLAttributes } from 'react'

import { cn } from '../../utils/cn'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm transition-colors hover:border-slate-700',
        className,
      )}
      {...props}
    />
  )
}


