import { createFileRoute } from '@tanstack/react-router'

import { badGatewayResponse, jsonResponse, unauthorizedResponse } from '@/utils/http'
import { Cursor, CursorApiError } from '@/lib/cursor'
import { withCursorToken } from '@/utils/cursor-session'

export const Route = createFileRoute('/api/cursor/repos')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        return withCursorToken(request, async (token) => {
          try {
            const client = new Cursor({ apiKey: token })
            const payload = await client.repositories()

            const repositories = Array.isArray(payload.repositories)
              ? payload.repositories
              : Array.isArray(payload.data)
                ? payload.data
                : []

            return jsonResponse({ repositories })
          } catch (error) {
            if (error instanceof CursorApiError) {
              if (error.status === 401) {
                return unauthorizedResponse()
              }

              console.error('Cursor client repositories request failed', error)
              return badGatewayResponse('Failed to fetch Cursor repositories', error.details)
            }

            console.error('Unexpected error fetching Cursor repositories', error)
            return badGatewayResponse('Failed to contact Cursor API')
          }
        })
      },
    },
  },
})

