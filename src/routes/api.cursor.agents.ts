import { createFileRoute } from '@tanstack/react-router'
import * as z from 'zod'

import { Cursor, CursorApiError } from '@/lib/cursor'
import { withCursorToken } from '@/utils/cursor-session'
import { badGatewayResponse, unauthorizedResponse, validationErrorResponse } from '@/utils/http'

const conversationEntrySchema = z.object({
  date: z.string(),
  type: z.enum(['internal', 'public']),
  author: z.object({
    role: z.enum(['team', 'customer']),
    name: z.string().optional(),
    handle: z.string().optional(),
  }),
  content: z.string().optional(),
})

const agentLaunchSchema = z.object({
  conversation: z.object({
    id: z.string().min(1, 'Conversation ID is required'),
    subject: z.string().min(1, 'Conversation subject is required'),
  }),
  messages: z.array(conversationEntrySchema),
  instructions: z.string().min(1, 'Instructions are required'),
  repository: z.string().min(1, 'Repository is required'),
  model: z.string().optional(),
})

type AgentLaunchPayload = z.infer<typeof agentLaunchSchema>

export const Route = createFileRoute('/api/cursor/agents')({
  server: {
    handlers: {
      POST: async ({ request }) => {        
        return withCursorToken(request, async (token) => {
          try {
            const body = await request.json()
            const parsed = agentLaunchSchema.safeParse(body)
            if (!parsed.success) {
              return validationErrorResponse(z.treeifyError(parsed.error))
            }

            const { repository, model } = parsed.data
            const cursor = new Cursor({ apiKey: token })
            const response = await cursor.agents.launch({
              prompt: { text: buildPrompt(parsed.data) },
              source: { repository },
              model,
            })

            return Response.json(response)
          } catch (error) {
            if (error instanceof CursorApiError) {
              if (error.status === 401) {
                return unauthorizedResponse()
              }
              console.error('Cursor client agents launch request failed', error)
              return badGatewayResponse('Failed to launch Cursor agent', error.details)
            }

            console.error('Unexpected error launching Cursor agent', error)
            return badGatewayResponse('Failed to contact Cursor API')
          }
        })
      },

      // List agents
      GET: async ({ request }) => {
        return withCursorToken(request, async (token) => {
          try {
            const cursor = new Cursor({ apiKey: token })
            const response = await cursor.agents.list({ limit: 20 })
            return Response.json({ agents: response.agents })
          } catch (error) {
            if (error instanceof CursorApiError) {
              if (error.status === 401) {
                return unauthorizedResponse()
              }
              console.error('Cursor client agents list request failed', error)
              return badGatewayResponse('Failed to fetch Cursor agents', error.details)
            }

            console.error('Unexpected error fetching Cursor agents', error)
            return badGatewayResponse('Failed to contact Cursor API')
          }
        })
      },
    },
  }
})

function buildPrompt(payload: AgentLaunchPayload) {
  const { conversation, messages, instructions } = payload
  return `
# Instructions
${instructions}
## Extra Context
For reference, I have included the conversation between myself and the customer:
Subject: ${conversation.subject}
<Messages>
${messages.map((message) => `${message.author.role}: ${message.content || ''}`).join('\n')}
</Messages>`
}