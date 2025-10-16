import * as TabsPrimitive from '@radix-ui/react-tabs'

import { cn } from '../../utils/cn'

export const Tabs = TabsPrimitive.Root

export const TabsList = TabsPrimitive.List

export const TabsTrigger = ({ className, ...props }: TabsPrimitive.TabsTriggerProps) => (
  <TabsPrimitive.Trigger
    className={cn(
      'rounded-md border border-transparent px-3 py-1.5 text-sm font-medium transition hover:bg-slate-800 data-[state=active]:border-slate-700 data-[state=active]:bg-slate-800 data-[state=active]:text-slate-100 data-[state=inactive]:text-slate-400',
      className,
    )}
    {...props}
  />
)

export const TabsContent = ({ className, ...props }: TabsPrimitive.TabsContentProps) => (
  <TabsPrimitive.Content className={cn('outline-none', className)} {...props} />
)


