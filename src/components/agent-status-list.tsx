import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Clock } from 'lucide-react'

import { useFrontContext } from '@/providers/front'
import { Section } from './ui/section'
import { Button } from './ui/button'
import { Alert } from './ui/alert'

interface AgentStatusListProps {
  conversationId: string
  agentIds: string[]
}

export function AgentStatusList({ conversationId, agentIds }: AgentStatusListProps) {
  const queryKey = useMemo(() => ['agents', conversationId, agentIds], [agentIds, conversationId])

  const { data, error, refetch, isRefetching } = useQuery({
    queryKey,
    enabled: agentIds.length > 0,
    refetchInterval: 300_000,
    queryFn: async () => {
      const response = await fetch('/api/cursor/agents', {
        credentials: 'include',
      })
      if (!response.ok) {
        return []
      }
      const results = await response.json()
      return results.agents as Array<{ id: string; name: string; status: string; updatedAt?: string, target?: { url?: string; autoCreatePr?: boolean; openAsCursorGithubApp?: boolean; skipReviewerRequest?: boolean; branchName?: string } }>
    },
  })

  useEffect(() => {
    if (agentIds.length > 0) {
      void refetch()
    }
  }, [agentIds, refetch])

  const handleManualRefresh = async () => {
    await refetch()
  }

  return (
    <Section 
      title="Background Agents" 
      cta={
        <Button variant="secondary" size="sm" onClick={handleManualRefresh} isLoading={isRefetching}>Refresh</Button>
      }>
      {agentIds.length === 0 ? (
        <Alert
          variant="info"
          title="No active agents"
          description="Start a background agent to see its status here."
          className="bg-slate-800/60"
        />
      ) : null}

      {error ? (
        <Alert variant="error" description={(error as Error).message} className="bg-red-500/10" />
      ) : null}

      <div className="mt-4 space-y-3">
        {data?.map((agent) => (
          <AgentStatusCard key={agent.id} agent={agent} />
        ))}
      </div>

      
    </Section>
  )
}

function AgentStatusCard({ agent }: { agent: { id: string; name: string; status: string; updatedAt?: string; target?: { url?: string; autoCreatePr?: boolean; openAsCursorGithubApp?: boolean; skipReviewerRequest?: boolean; branchName?: string } } }) {
  const front = useFrontContext()
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-sm">
      <div className="flex items-center justify-between text-slate-300">
        <a 
          href={agent.target?.url}
          onClick={(e) => { e.preventDefault(); agent.target?.url ? front.context?.openUrl(agent.target?.url) : undefined }} 
          className="font-medium cursor-pointer hover:underline"
        >
          {agent.name}
        </a>
        <span className="rounded-full bg-slate-800 px-2 py-1 text-xs uppercase tracking-wide text-slate-400">
          {agent.status}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
        <Clock className="size-3" />
        <span>{agent.updatedAt ? new Date(agent.updatedAt).toLocaleString() : 'Just now'}</span>
      </div>
    </div>
  )
}
