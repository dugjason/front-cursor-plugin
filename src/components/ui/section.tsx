import type { HTMLAttributes } from 'react'

import { cn } from '../../utils/cn'

interface SectionProps extends HTMLAttributes<HTMLDivElement> {
  title: string
  cta?: React.ReactNode
}

export function Section({ title, cta, children, className, ...props }: SectionProps) {
  return (
    <section
      className={cn('rounded-xl border border-slate-800 bg-slate-900/50 shadow-sm', className)}
      {...props}
    >
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">{title}</h2>
        {cta ? <div className="ml-4">{cta}</div> : null}
      </header>
      <div className="px-4 py-3 text-sm text-slate-200 flex flex-col gap-2">{children}</div>
    </section>
  )
}


