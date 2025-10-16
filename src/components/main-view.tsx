import { useMemo } from 'react'
import type { SingleConversationContext } from '@frontapp/plugin-sdk'

import { useFrontContext } from '@/providers/front'
import { Alert } from './ui/alert'
import { useAgentRegistry } from '../hooks/use-agent-registry'
import { ConversationSummary } from './conversation-summary'
import { AgentForm } from './agent-form'
import { AgentStatusList } from './agent-status-list'

export function MainView() {
  const { context } = useFrontContext()

  const content = useMemo(() => {
    if (!context) {
      return <LoadingState />
    }

    switch (context.type) {
      case 'noConversation':
        return (
          <div className="p-6">
            <Alert
              variant="info"
              title="No conversation selected"
              description="Select a conversation in Front to start a background agent."
            />
          </div>
        )
      case 'multiConversations':
        return (
          <div className="p-6">
            <Alert
              variant="warning"
              title="Multiple conversations selected"
              description="Please select a single conversation to start a background agent."
            />
          </div>
        )
      case 'singleConversation':
        return <SingleConversationView context={context} />
      default:
        return (
          <div className="p-6">
            <Alert
              variant="error"
              title="Unsupported context"
              description={`Context type ${context.type} is not supported by this plugin.`}
            />
          </div>
        )
    }
  }, [context])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {content}
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 py-12">
      <div className="space-y-2 text-center text-slate-400">
        <p className="text-sm uppercase tracking-wide">Loading Front context</p>
        <p className="text-xs text-slate-500">Waiting for Front SDK updates…</p>
      </div>
    </div>
  )
}

function SingleConversationView({ context }: { context: SingleConversationContext }) {
  const { registerAgent, agentIds } = useAgentRegistry(context.conversation.id)

  return (
    <div className="px-4 py-6">
      <div className="flex flex-col gap-4">
        <ConversationSummary
          context={context}
        />
        <AgentForm
          conversationContext={context}
          onCreated={registerAgent}
        />
        <AgentStatusList
          conversationId={context.conversation.id}
          agentIds={agentIds}
        />
      </div>
    </div>
  )
}

