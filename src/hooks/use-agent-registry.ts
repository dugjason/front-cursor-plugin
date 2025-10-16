import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

const STORAGE_KEY = 'cursor_agents_by_conversation'

interface AgentRegistryEntry {
  agentIds: string[]
  lastUpdatedAt: number
}

type AgentRegistry = Record<string, AgentRegistryEntry>

export function useAgentRegistry(conversationId: string | undefined) {
  const queryClient = useQueryClient()
  const [registry, setRegistry] = useState<AgentRegistry>(() => {
    if (typeof window === 'undefined') {
      return {}
    }
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<string, Partial<AgentRegistryEntry>>> | undefined
        const sanitized: AgentRegistry = {}
        if (parsed && typeof parsed === 'object') {
          for (const [convId, entry] of Object.entries(parsed)) {
            if (!entry || typeof entry !== 'object') continue
            const idsRaw = Array.isArray(entry.agentIds) ? entry.agentIds : []
            const ids = idsRaw.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
            if (ids.length > 0) {
              sanitized[convId] = {
                agentIds: ids,
                lastUpdatedAt: typeof entry.lastUpdatedAt === 'number' ? entry.lastUpdatedAt : Date.now(),
              }
            }
          }
        }
        return sanitized
      }
    } catch (error) {
      console.warn('Failed to parse agent registry from storage', error)
    }
    return {}
  })

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(registry))
  }, [registry])

  const current = useMemo(() => {
    if (!conversationId) {
      return undefined
    }
    return registry[conversationId]
  }, [conversationId, registry])

  const registerAgent = (agentId: string | undefined | null) => {
    if (!conversationId) {
      return
    }
    if (typeof agentId !== 'string' || agentId.trim().length === 0) {
      return
    }
    setRegistry((prev) => {
      const existing = prev[conversationId] ?? { agentIds: [], lastUpdatedAt: Date.now() }
      if (existing.agentIds.includes(agentId)) {
        return prev
      }
      return {
        ...prev,
        [conversationId]: {
          agentIds: [...existing.agentIds, agentId],
          lastUpdatedAt: Date.now(),
        },
      }
    })

    // Proactively refresh any active agent status queries for this conversation
    queryClient.refetchQueries({ queryKey: ['agents', conversationId], type: 'active' })
  }

  return {
    entry: current,
    registerAgent,
    agentIds: current?.agentIds ?? [],
  }
}


