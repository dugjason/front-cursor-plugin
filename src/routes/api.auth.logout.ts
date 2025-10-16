import { createFileRoute } from '@tanstack/react-router'

import { clearSessionCookie } from '@/utils/cookie'

export const Route = createFileRoute('/api/auth/logout')({
  server: {
    handlers: {
      POST: () => {
        const cookie = clearSessionCookie()
        return new Response(null, { status: 204, headers: { 'Set-Cookie': cookie } })
      },
    },
  },
})

