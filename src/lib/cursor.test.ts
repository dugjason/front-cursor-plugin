import { describe, expect, it, vi } from 'vitest'

import { Cursor } from './cursor'

interface JsonResponseInit {
  ok?: boolean
  status?: number
  contentType?: string
  textValue?: string
}

const createJsonResponse = <T>(data: T, init?: JsonResponseInit) => {
  const jsonResult = Promise.resolve(data)
  const textResult = Promise.resolve(init?.textValue ?? JSON.stringify(data))

  return {
    ok: init?.ok ?? true,
    status: init?.status ?? 200,
    headers: {
      get(name: string) {
        return name.toLowerCase() === 'content-type'
          ? init?.contentType ?? 'application/json'
          : null
      },
    },
    json: vi.fn(() => jsonResult),
    text: vi.fn(() => textResult),
  } as unknown as Response
}

describe('Cursor client', () => {
  const apiKey = 'test-api-key'

  it('requires an API key', () => {
    expect(() => new Cursor({ apiKey: '' })).toThrow('Cursor API key is required')
  })

  it('fetches models', async () => {
    const fetchMock = vi.fn().mockResolvedValue(createJsonResponse({ models: ['claude'] }))
    const client = new Cursor({ apiKey, fetchImpl: fetchMock })

    const result = await client.models()

    expect(result).toEqual({ models: ['claude'] })

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(url.toString()).toBe('https://api.cursor.com/v0/models')
    expect(init.method).toBe('GET')
    expect((init.headers as Headers).get('Authorization')).toBe(`Bearer ${apiKey}`)
  })

  it('lists agents with query params', async () => {
    const fetchMock = vi.fn().mockResolvedValue(createJsonResponse({ agents: [], nextCursor: 'next' }))
    const client = new Cursor({ apiKey, fetchImpl: fetchMock })

    const response = await client.agents.list({ limit: 10, cursor: 'cursor-val' })

    expect(response).toEqual({ agents: [], nextCursor: 'next' })

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(url.pathname).toBe('/v0/agents')
    expect(url.searchParams.get('limit')).toBe('10')
    expect(url.searchParams.get('cursor')).toBe('cursor-val')
    expect(init.method).toBe('GET')
  })

  it('launches an agent', async () => {
    const launchPayload = {
      prompt: { text: 'Do a thing' },
      source: { repository: 'https://github.com/org/repo' },
    }

    const fetchMock = vi.fn().mockResolvedValue(
      createJsonResponse({
        id: 'agent_1',
        name: 'Agent',
        status: 'CREATING',
        source: launchPayload.source,
        target: {},
        createdAt: '2024-01-01T00:00:00Z',
      }),
    )

    const client = new Cursor({ apiKey, fetchImpl: fetchMock })
    const response = await client.agents.launch(launchPayload)

    expect(response.id).toBe('agent_1')

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(url.pathname).toBe('/v0/agents')
    expect(init.method).toBe('POST')
    expect((init.headers as Headers).get('Content-Type')).toBe('application/json')
    expect(JSON.parse(init.body as string)).toEqual(launchPayload)
  })

  it('adds a follow-up to an agent', async () => {
    const fetchMock = vi.fn().mockResolvedValue(createJsonResponse({ id: 'agent_1' }))
    const client = new Cursor({ apiKey, fetchImpl: fetchMock })

    const followUpPayload = { id: 'agent_1', prompt: { text: 'more work' } }
    const result = await client.agents.followUp(followUpPayload)

    expect(result).toEqual({ id: 'agent_1' })

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(url.pathname).toBe('/v0/agents/agent_1/followup')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ prompt: { text: 'more work' } })
  })

  it('deletes an agent', async () => {
    const fetchMock = vi.fn().mockResolvedValue(createJsonResponse({ id: 'agent_1' }))
    const client = new Cursor({ apiKey, fetchImpl: fetchMock })

    const response = await client.agents.delete('agent_1')

    expect(response).toEqual({ id: 'agent_1' })

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(url.pathname).toBe('/v0/agents/agent_1')
    expect(init.method).toBe('DELETE')
    expect(init.body).toBeUndefined()
  })

  it('retrieves agent conversation history', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(createJsonResponse({ id: 'agent_1', messages: [{ id: 'msg', type: 'user_message', text: 'Hello' }] }))
    const client = new Cursor({ apiKey, fetchImpl: fetchMock })

    const response = await client.agents.conversation('agent_1')

    expect(response.messages).toHaveLength(1)

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(url.pathname).toBe('/v0/agents/agent_1/conversation')
  })

  it('throws CursorApiError when the API responds with an error', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      createJsonResponse(
        {
          error: { message: 'Internal error' },
        },
        {
          ok: false,
          status: 500,
        },
      ),
    )

    const client = new Cursor({ apiKey, fetchImpl: fetchMock })

    await expect(client.models()).rejects.toMatchObject({
      status: 500,
      details: { error: { message: 'Internal error' } },
    })
  })

  it('supports custom base URLs', async () => {
    const fetchMock = vi.fn().mockResolvedValue(createJsonResponse({ models: [] }))
    const baseUrl = 'https://staging.cursor.test'
    const client = new Cursor({ apiKey, baseUrl, fetchImpl: fetchMock })

    await client.models()

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(url.origin).toBe(baseUrl)
  })
})

