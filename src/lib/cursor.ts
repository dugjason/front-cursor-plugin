interface CursorClientOptions {
  apiKey: string
  baseUrl?: string
  fetchImpl?: typeof fetch
}

type MaybeRecord = Record<string, unknown> | undefined

class CursorApiError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'CursorApiError'
    this.status = status
    this.details = details
  }
}

interface RequestConfig {
  path: string
  method?: string
  searchParams?: URLSearchParams
  body?: unknown
}

export interface CursorModel {
  id?: string
  name?: string
  description?: string
  contextTokens?: number
  vendor?: string
  [key: string]: unknown
}

export interface CursorModelsResponse {
  models?: string[]
  data?: CursorModel[]
}

export interface CursorRepositoriesResponse {
  repositories?: CursorRepository[]
  data?: CursorRepository[]
}

export interface CursorRepository {
  id?: string
  owner?: string
  name?: string
  repository?: string
  full_name?: string
  html_url?: string
  private?: boolean
  [key: string]: unknown
}

export interface CursorAgentListParams {
  cursor?: string
  limit?: number
}

export interface CursorAgentListResponse {
  agents: CursorAgentSummary[]
  nextCursor?: string
}

export interface CursorAgentSummary {
  id: string
  name: string
  status: string
  source?: MaybeRecord
  target?: MaybeRecord
  summary?: string
  createdAt: string
}

export interface CursorAgent {
  id: string
  name: string
  status: string
  source?: MaybeRecord
  target?: MaybeRecord
  summary?: string
  createdAt: string
}

export interface CursorAgentConversationResponse {
  id: string
  messages: CursorAgentMessage[]
}

export interface CursorAgentMessage {
  id: string
  type: 'user_message' | 'assistant_message'
  text: string
}

export interface CursorAgentLaunchRequest {
  prompt: {
    text: string
    images?: CursorImage[]
  }
  model?: string
  source: {
    repository: string
    ref?: string
  }
  target?: {
    autoCreatePr?: boolean
    openAsCursorGithubApp?: boolean
    skipReviewerRequest?: boolean
    branchName?: string
  }
  webhook?: {
    url: string
    secret?: string
  }
}

export interface CursorImage {
  data: string
  dimension?: {
    width: number
    height: number
  }
}

export interface CursorAgentLaunchResponse {
  id: string
  name: string
  status: string
  source: MaybeRecord
  target: MaybeRecord
  createdAt: string
}

export interface CursorAgentFollowUpRequest {
  id: string
  prompt: {
    text: string
    images?: CursorImage[]
  }
}

export interface CursorAgentFollowUpResponse {
  id: string
}

export interface CursorDeleteAgentResponse {
  id: string
}

export interface CursorMeResponse {
  apiKeyName: string
  createdAt: string
  userEmail?: string
}

export class Cursor {
  private readonly apiKey: string
  private readonly baseUrl: string
  private readonly fetchImpl: typeof fetch

  constructor(options: CursorClientOptions) {
    if (!options?.apiKey) {
      throw new Error('Cursor API key is required')
    }

    this.apiKey = options.apiKey
    this.baseUrl = options.baseUrl ?? 'https://api.cursor.com'
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  readonly agents = {
    list: (params?: CursorAgentListParams) => this.listAgents(params),
    fetch: (id: string) => this.getAgent(id),
    conversation: (id: string) => this.getAgentConversation(id),
    launch: (payload: CursorAgentLaunchRequest) => this.launchAgent(payload),
    followUp: (payload: CursorAgentFollowUpRequest) => this.followUp(payload),
    delete: (id: string) => this.deleteAgent(id),
  }

  /**
   * Retrieves the list of available models.
   */
  async models(): Promise<CursorModelsResponse> {
    return this.request<CursorModelsResponse>({ path: '/v0/models' })
  }

  /**
   * Retrieves the current user's information.
   */
  async me(): Promise<CursorMeResponse> {
    return this.request<CursorMeResponse>({ path: '/v0/me' })
  }

  /**
   * Retrieves the list of available repositories.
   */
  async repositories(): Promise<CursorRepositoriesResponse> {
    return this.request<CursorRepositoriesResponse>({ path: '/v0/repositories' })
  }

  /**
   * Retrieves the list of agents for the current user.
   */
  private async listAgents(params?: CursorAgentListParams): Promise<CursorAgentListResponse> {
    let searchParams: URLSearchParams | undefined
    if (params) {
      searchParams = new URLSearchParams()
      if (params.limit !== undefined) {
        searchParams.set('limit', String(params.limit))
      }
      if (params.cursor) {
        searchParams.set('cursor', params.cursor)
      }
    }
    return this.request<CursorAgentListResponse>({ path: '/v0/agents', searchParams })
  }

  /**
   * Retrieves the details of a specific agent.
   */
  private async getAgent(id: string): Promise<CursorAgent> {
    this.assertId(id, 'Agent id is required for fetch')
    return this.request<CursorAgent>({ path: `/v0/agents/${id}` })
  }

  /**
   * Retrieves the conversation history for a specific agent.
   */
  private async getAgentConversation(id: string): Promise<CursorAgentConversationResponse> {
    this.assertId(id, 'Agent id is required for conversation')
    return this.request<CursorAgentConversationResponse>({ path: `/v0/agents/${id}/conversation` })
  }

  /**
   * Launches a new agent.
   */
  private async launchAgent(payload: CursorAgentLaunchRequest): Promise<CursorAgentLaunchResponse> {
    this.assertPayload(payload, 'Agent launch payload is required')
    return this.request<CursorAgentLaunchResponse>({ path: '/v0/agents', method: 'POST', body: payload })
  }

  /**
   * Adds a follow-up message to an existing agent.
   */
  private async followUp(payload: CursorAgentFollowUpRequest): Promise<CursorAgentFollowUpResponse> {
    this.assertPayload(payload, 'Follow-up payload is required')
    this.assertId(payload.id, 'Agent id is required for follow-up')
    const { id, ...rest } = payload
    return this.request<CursorAgentFollowUpResponse>({
      path: `/v0/agents/${id}/followup`,
      method: 'POST',
      body: rest,
    })
  }

  /**
   * Deletes an existing agent.
   */
  private async deleteAgent(id: string): Promise<CursorDeleteAgentResponse> {
    this.assertId(id, 'Agent id is required for delete')
    return this.request<CursorDeleteAgentResponse>({ path: `/v0/agents/${id}`, method: 'DELETE' })
  }

  private async request<T>(config: RequestConfig): Promise<T> {
    const url = new URL(config.path, this.baseUrl)
    if (config.searchParams) {
      config.searchParams.forEach((value, key) => {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, value)
        }
      })
    }

    const headers = new Headers({
      Accept: 'application/json',
      Authorization: `Bearer ${this.apiKey}`,
    })

    const init: RequestInit = {
      method: config.method ?? 'GET',
      headers,
    }

    if (config.body !== undefined) {
      headers.set('Content-Type', 'application/json')
      init.body = JSON.stringify(config.body)
    }

    const response = await this.fetchImpl(url, init)

    if (response.ok) {
      if (response.status === 204) {
        return undefined as unknown as T
      }

      if (response.headers.get('Content-Type')?.includes('application/json')) {
        return (await response.json()) as T
      }

      return (await response.text()) as unknown as T
    }

    let details: unknown
    const contentType = response.headers.get('Content-Type') ?? ''
    try {
      if (contentType.includes('application/json')) {
        details = await response.json()
      } else {
        const text = await response.text()
        details = text ? { message: text } : undefined
      }
    } catch (error) {
      details = { parseError: (error as Error).message }
    }

    throw new CursorApiError(`Cursor API request failed with status ${response.status}`, response.status, details)
  }

  private assertId(value: string | undefined, message: string) {
    if (!value) {
      throw new Error(message)
    }
  }

  private assertPayload<T>(payload: T | undefined, message: string) {
    if (!payload) {
      throw new Error(message)
    }
  }
}

export { CursorApiError }
