import { createFileRoute } from '@tanstack/react-router'
import { useSession } from '@/providers/session'
import { LoginView } from '@/components/login-view'
import { MainView } from '@/components/main-view'

export const Route = createFileRoute('/')({
  component: App,
})

function App() {
  const { isAuthenticated, isLoading } = useSession()

  if (isLoading) {
    return <LoadingState />
  }

  if (!isAuthenticated) {
    return <LoginView />
  }

  return <MainView />
}

function LoadingState() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
      <div className="text-center">
        <p className="text-sm uppercase tracking-wide">Loading session</p>
        <p className="mt-2 text-xs text-slate-500">Checking authentication status…</p>
      </div>
    </div>
  )
}
  