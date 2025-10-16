import { createFileRoute } from '@tanstack/react-router'

import { badGatewayResponse, jsonResponse, unauthorizedResponse } from '@/utils/http'
import { withCursorToken } from '@/utils/cursor-session'
import { Cursor, CursorApiError } from '@/lib/cursor'

export const Route = createFileRoute('/api/cursor/models')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        return withCursorToken(request, async (token) => {
          try {
            const client = new Cursor({ apiKey: token })
            const payload = await client.models()

            const models = Array.isArray(payload.data)
              ? payload.data
              : Array.isArray(payload.models)
                ? payload.models.map((entry) => ({
                    id: entry,
                    name: entry,
                  }))
                : []

            return jsonResponse({ models })
          } catch (error) {
            if (error instanceof CursorApiError) {
              if (error.status === 401) {
                return unauthorizedResponse()
              }

              console.error('Cursor client models request failed', error)
              return badGatewayResponse('Failed to fetch Cursor models', error.details)
            }

            console.error('Unexpected error fetching Cursor models', error)
            return badGatewayResponse('Failed to contact Cursor API')
          }
        })
      },
    },
  },
})

