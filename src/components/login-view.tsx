import { useId, useState } from 'react'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck, Unlock } from 'lucide-react'

import { useSession } from '@/providers/session'
import { Button } from './ui/button'
import { Input } from './ui/input'

export function LoginView() {
  const queryClient = useQueryClient()
  const { refetch } = useSession()
  const [token, setToken] = useState('')
  const [error, setError] = useState<string | null>(null)
  const tokenFieldId = useId()

  const loginMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token }),
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        const message = payload?.errors ? 'Please check the API token provided.' : 'Login failed.'
        throw new Error(message)
      }
    },
    onSuccess: async () => {
      setToken('')
      setError(null)
      await queryClient.invalidateQueries({ queryKey: ['session'] })
      await refetch()
    },
    onError: (err: unknown) => {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Login failed. Please try again.')
      }
    },
  })

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!token.trim()) {
      setError('Please enter a valid API token')
      return
    }
    loginMutation.mutate()
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 py-12 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-xl">
        <div className="flex items-center gap-3 text-cyan-300">
          <ShieldCheck className="h-6 w-6" />
          <p className="text-sm uppercase tracking-wide text-slate-400">Cursor Sidebar Plugin</p>
        </div>
        <h1 className="mt-3 text-2xl font-semibold">Authenticate with Cursor</h1>
        <p className="mt-2 text-sm text-slate-400">
          Provide your Cursor API token. We will encrypt it and store it securely in a cookie on this device.
        </p>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <label className="space-y-2 text-sm" htmlFor={tokenFieldId}>
            <span className="font-medium text-slate-300">Cursor API Token</span>
            <Input
              id={tokenFieldId}
              name="token"
              autoComplete="off"
              spellCheck={false}
              placeholder="key_abc123..."
              type="password"
              value={token}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => setToken(event.target.value)}
            />
          </label>

          {error ? <p className="text-sm text-red-400">{error}</p> : null}

          <Button type="submit" className="w-full" isLoading={loginMutation.isPending}>
            <Unlock className="size-4" />
            Connect to Cursor
          </Button>
        </form>
      </div>
    </div>
  )
}


