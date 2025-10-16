import type { ButtonHTMLAttributes, ForwardedRef } from 'react'
import { forwardRef } from 'react'

import { Loader2 } from 'lucide-react'

import { cn } from '../../utils/cn'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'default' | 'sm' | 'lg'
  isLoading?: boolean
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-cyan-500 text-white hover:bg-cyan-400 focus-visible:ring-cyan-500 disabled:bg-cyan-700',
  secondary:
    'bg-slate-800 text-slate-100 hover:bg-slate-700 focus-visible:ring-slate-600 disabled:bg-slate-900',
  ghost:
    'bg-transparent text-slate-100 hover:bg-slate-800 focus-visible:ring-slate-600 disabled:text-slate-500 disabled:hover:bg-transparent',
}

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  default: 'h-10 px-4 py-2 text-sm',
  sm: 'h-8 px-3 py-1 text-xs',
  lg: 'h-12 px-6 py-3 text-base',
}

export const Button = forwardRef(function Button(
  {
    className,
    variant = 'primary',
    size = 'default',
    isLoading = false,
    children,
    disabled,
    type = 'button',
    ...props
  }: ButtonProps,
  ref: ForwardedRef<HTMLButtonElement>,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </button>
  )
})


