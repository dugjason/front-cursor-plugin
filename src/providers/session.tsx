import { createContext, useContext, useMemo, useState, useCallback } from 'react'

import { useQuery, useQueryClient } from '@tanstack/react-query'

interface SessionContextValue {
  isAuthenticated: boolean
  isLoading: boolean
  refetch: () => Promise<void>
  logout: () => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()

  const [isRefreshing, setRefreshing] = useState(false)

  const { data, isLoading, refetch } = useQuery<{ authenticated: boolean }>({
    queryKey: ['session'],
    queryFn: async () => {
      const res = await fetch('/api/auth/session', {
        credentials: 'include',
      })
      if (!res.ok) {
        throw new Error('Failed to fetch session')
      }
      return res.json()
    },
    staleTime: 0,
  })

  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await queryClient.invalidateQueries({ queryKey: ['session'] })
      await refetch()
    } finally {
      setRefreshing(false)
    }
  }, [queryClient, refetch])

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    })
    await refresh()
  }, [refresh])

  const value = useMemo<SessionContextValue>(() => {
    return {
      isAuthenticated: Boolean(data?.authenticated),
      isLoading: isLoading || isRefreshing,
      refetch: refresh,
      logout,
    }
  }, [data?.authenticated, isLoading, isRefreshing, logout, refresh])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) {
    throw new Error('useSession must be used within SessionProvider')
  }
  return ctx
}


