import { createContext, useContext, useEffect, useMemo, useState } from 'react'

import type { ApplicationContext } from '@frontapp/plugin-sdk'

type FrontStatus =
  | 'waiting-for-sdk'
  | 'sdk-loaded'
  | 'waiting-for-context'
  | 'context-received'
  | 'no-context'
  | 'error'

export interface FrontContextValue {
  status: FrontStatus
  context: ApplicationContext | null
  agentIdsForConversation: Record<string, string[]>
  registerAgentForConversation: (conversationId: string, agentId: string) => void
}

const FrontContext = createContext<FrontContextValue | null>(null)

export function useFrontContext() {
  const ctx = useContext(FrontContext)
  if (!ctx) {
    throw new Error('useFrontContext must be used within a FrontContextProvider')
  }
  return ctx
}

interface FrontContextProviderProps {
  children: React.ReactNode
}

export function FrontContextProvider({ children }: FrontContextProviderProps) {
  const [status, setStatus] = useState<FrontStatus>('waiting-for-sdk')
  const [context, setContext] = useState<ApplicationContext | null>(null)

  useEffect(() => {
    let subscription: { unsubscribe(): void } | undefined
    let active = true

    async function init() {
      try {
        const { default: Front } = await import('@frontapp/plugin-sdk')
        if (!active) {
          return
        }
        setStatus('sdk-loaded')
        subscription = Front.contextUpdates.subscribe((incomingContext) => {
          setContext(incomingContext as ApplicationContext)

          if (incomingContext.type === 'noConversation' || incomingContext.type === 'multiConversations') {
            setStatus('no-context')
          } else {
            setStatus('context-received')
          }
        })

        setStatus('waiting-for-context')
      } catch (error) {
        setStatus('error')
        console.error('Failed to load Front SDK', error)
      }
    }

    init()

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!context) {
      return
    }

    if (context.type === 'noConversation' || context.type === 'multiConversations') {
      setStatus('no-context')
    }
  }, [context])

  const [agentRegistry, setAgentRegistry] = useState<Record<string, string[]>>({})

  const registerAgentForConversation = useMemo(
    () =>
      (conversationId: string, agentId: string) => {
        setAgentRegistry((prev) => {
          const existing = prev[conversationId] ?? []
          if (existing.includes(agentId)) {
            return prev
          }
          return {
            ...prev,
            [conversationId]: [...existing, agentId],
          }
        })
      },
    [],
  )

  const value = useMemo<FrontContextValue>(
    () => ({
      status,
      context,
      agentIdsForConversation: agentRegistry,
      registerAgentForConversation,
    }),
    [agentRegistry, context, registerAgentForConversation, status],
  )

  return <FrontContext.Provider value={value}>{children}</FrontContext.Provider>
}

