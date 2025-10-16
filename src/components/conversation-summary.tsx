import type { SingleConversationContext } from '@frontapp/plugin-sdk'

import { Section } from './ui/section'

interface ConversationSummaryProps {
  context: SingleConversationContext
}

export function ConversationSummary({ context }: ConversationSummaryProps) {
  const { conversation } = context

  return (
    <Section title="Conversation" className="space-y-4">
      <SummaryItem label="Subject" value={conversation.subject ?? 'Untitled conversation'} />
      <SummaryItem label="Status" value={conversation.status} />
      <SummaryItem
        label="Recipient"
        value={conversation.recipient?.name ?? conversation.recipient?.handle ?? 'Unknown recipient'}
      />
    </Section>
  )
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm text-slate-200">{value}</p>
    </div>
  )
}


