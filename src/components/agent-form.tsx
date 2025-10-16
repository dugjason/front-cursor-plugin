import { useEffect, useMemo, useState, useId, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import type { SingleConversationContext } from '@frontapp/plugin-sdk'
import { useMutation, useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { Loader2, BotIcon } from 'lucide-react'

import { Section } from './ui/section'
import { Textarea } from './ui/textarea'
import { Button } from './ui/button'
import { Alert } from './ui/alert'
import { buildConversationMessages } from '@/utils/messages'
import type { CursorRepository, CursorModel } from '@/lib/cursor'

interface AgentFormProps {
  conversationContext: SingleConversationContext
  onCreated?: (agentId: string) => void
}

const MODEL_STORAGE_KEY = 'cursor_selected_model'
const AUTO_MODEL_ID = 'auto'
const REPOSITORY_STORAGE_KEY = 'cursor_selected_repository'
const FIVE_MINUTES = 5 * 60 * 1000

function resolveRepositoryOptionValue(repository: CursorRepository): string {
  if (repository.id != null && `${repository.id}`.length > 0) {
    return `${repository.id}`
  }

  if (repository.repository) {
    return repository.repository
  }

  if (repository.full_name) {
    return repository.full_name
  }

  if (repository.owner && repository.name) {
    return `${repository.owner}/${repository.name}`
  }

  if (repository.name) {
    return repository.name
  }

  if (repository.html_url) {
    return repository.html_url
  }

  return ''
}

export function AgentForm({ conversationContext, onCreated }: AgentFormProps) {
  const repositorySelectId = useId()
  const modelSelectId = useId()
  const instructionsTextareaId = useId()
  const [instructions, setInstructions] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [selectedRepository, setSelectedRepository] = useState(() => {
    if (typeof window === 'undefined') {
      return ''
    }
    return window.localStorage.getItem(REPOSITORY_STORAGE_KEY) ?? ''
  })
  const [selectedModel, setSelectedModel] = useState(() => {
    if (typeof window === 'undefined') {
      return AUTO_MODEL_ID
    }
    return window.localStorage.getItem(MODEL_STORAGE_KEY) ?? AUTO_MODEL_ID
  })
  

  const contextSnapshot = useMemo(() => buildContextSnapshot(conversationContext), [conversationContext])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }
    if (selectedRepository) {
      window.localStorage.setItem(REPOSITORY_STORAGE_KEY, selectedRepository)
    } else {
      window.localStorage.removeItem(REPOSITORY_STORAGE_KEY)
    }
  }, [selectedRepository])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }
    window.localStorage.setItem(MODEL_STORAGE_KEY, selectedModel)
  }, [selectedModel])

  const reposQuery = useQuery<{ repositories: CursorRepository[] }, Error>({
    queryKey: ['cursor', 'repositories'],
    staleTime: FIVE_MINUTES,
    gcTime: FIVE_MINUTES,
    queryFn: async () => {
      const response = await fetch('/api/cursor/repos', {
        credentials: 'include',
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        const message = payload?.error ?? 'Failed to load repositories'
        throw new Error(message)
      }
      return response.json() as Promise<{ repositories: CursorRepository[] }>
    },
  })

  const modelsQuery = useQuery<{ models: CursorModel[] }, Error>({
    queryKey: ['cursor', 'models'],
    staleTime: FIVE_MINUTES,
    gcTime: FIVE_MINUTES,
    queryFn: async () => {
      const response = await fetch('/api/cursor/models', {
        credentials: 'include',
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        const message = payload?.error ?? 'Failed to load models'
        throw new Error(message)
      }
      return response.json() as Promise<{ models: CursorModel[] }>
    },
  })

  useEffect(() => {
    const repositories = reposQuery.data?.repositories
    if (!repositories?.length) {
      return
    }

    if (
      selectedRepository &&
      repositories.some((repository) => resolveRepositoryOptionValue(repository) === selectedRepository)
    ) {
      return
    }

    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(REPOSITORY_STORAGE_KEY) : null
    if (stored && repositories.some((repository) => resolveRepositoryOptionValue(repository) === stored)) {
      setSelectedRepository(stored)
      return
    }

    const fallbackValue = resolveRepositoryOptionValue(repositories[0] ?? {})
    setSelectedRepository(fallbackValue)
  }, [reposQuery.data?.repositories, selectedRepository])

  useEffect(() => {
    const models = modelsQuery.data?.models
    if (!models || selectedModel === AUTO_MODEL_ID) {
      return
    }
    const exists = models.some((model) => model.id === selectedModel)
    if (!exists) {
      setSelectedModel(AUTO_MODEL_ID)
    }
  }, [modelsQuery.data?.models, selectedModel])

  const mutation = useMutation({
    mutationFn: async () => {
      const messages = await buildConversationMessages(conversationContext)

      const response = await fetch('/api/cursor/agents', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation: {
            id: contextSnapshot.conversation.id,
            subject: contextSnapshot.conversation.subject,          
          },
          messages,
          instructions,
          repository: selectedRepository || undefined,
          model: selectedModel === AUTO_MODEL_ID ? undefined : selectedModel,
        }),
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        throw new Error(payload?.error ?? 'Failed to start agent')
      }

      return response.json() as Promise<{ id: string }>
    },
    onSuccess: async (agent) => {
      setInstructions('')
      setError(null)

      if (agent && typeof agent.id === 'string' && agent.id.trim().length > 0) {
        onCreated?.(agent.id)
      }
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Failed to start agent'
      setError(message)
    },
  })

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!instructions.trim()) {
      setError('Please provide instructions for the agent')
      return
    }
    mutation.mutate()
  }

  return (
    <Section title="Start Background Agent">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <RepositoryPicker
          selectId={repositorySelectId}
          query={reposQuery}
          selectedRepository={selectedRepository}
          onChange={setSelectedRepository}
        />

        <ModelPicker
          selectId={modelSelectId}
          query={modelsQuery}
          selectedModel={selectedModel}
          onChange={setSelectedModel}
        />

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wide text-slate-400" htmlFor={instructionsTextareaId}>
            Additional instructions
          </label>
          <Textarea
            id={instructionsTextareaId}
            placeholder="Summarize the conversation and prepare next actions..."
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
          />
          <p className="text-xs text-slate-500">
            Provide additional context for the Cursor agent. Conversation transcript and metadata are attached
            automatically.
          </p>
        </div>

        {error ? <Alert variant="error" description={error} /> : null}

        <Button type="submit" className="w-full" isLoading={mutation.isPending}>
          <BotIcon size={16} />
          Start Background Agent
        </Button>
      </form>
    </Section>
  )
}

interface PickerBaseProps {
  label: string
  htmlFor?: string
  description: string
  error?: string | null
  children: ReactNode
}

function PickerBase({ label, htmlFor, description, error, children }: PickerBaseProps) {
  return (
    <div className="space-y-2">
      <label className="text-xs uppercase tracking-wide text-slate-400" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      <p className="text-xs text-slate-500">{description}</p>
      {error ? <Alert variant="error" description={error} /> : null}
    </div>
  )
}

interface RepositoryPickerProps {
  selectId: string
  query: UseQueryResult<{ repositories: CursorRepository[] }, Error>
  selectedRepository: string
  onChange: Dispatch<SetStateAction<string>>
}

function RepositoryPicker({ selectId, query, selectedRepository, onChange }: RepositoryPickerProps) {
  const description = query.isLoading
    ? 'Fetching repositories from Cursor…'
    : query.error instanceof Error
      ? `Failed to load repositories: ${query.error.message}`
      : 'Choose the default repository for new agents. Your selection is saved for next time.'

  return (
    <PickerBase
      label="Repository"
      htmlFor={selectId}
      description={description}
      error={
        query.error instanceof Error
          ? `${query.error.message}. Try refreshing the page or check your Cursor credentials.`
          : null
      }
    >
      {query.isLoading ? (
        <div className="flex h-10 w-full items-center justify-center rounded-md border border-slate-700 bg-slate-900 px-3 text-sm text-slate-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading repositories…
        </div>
      ) : (
        <select
          id={selectId}
          className="flex h-10 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
          value={selectedRepository}
          onChange={(event) => onChange(event.target.value)}
          disabled={query.isLoading || !!query.error}
        >
          <option value="">Select a repository</option>
          {query.data?.repositories.map((repo) => {
            const optionValue = resolveRepositoryOptionValue(repo)
            return (
              <option key={`${repo.id ?? optionValue}`} value={optionValue}>
                {(repo.owner && repo.name ? `${repo.owner}/${repo.name}` : repo.name ??  optionValue)}
              </option>
            )
          })}
        </select>
      )}
    </PickerBase>
  )
}

interface ModelPickerProps {
  selectId: string
  query: UseQueryResult<{ models: CursorModel[] }, Error>
  selectedModel: string
  onChange: Dispatch<SetStateAction<string>>
}

function ModelPicker({ selectId, query, selectedModel, onChange }: ModelPickerProps) {
  const description = query.isLoading
    ? 'Loading available models…'
    : query.error instanceof Error
      ? `Failed to load models: ${query.error.message}`
      : 'Select a specific model or choose Auto to let Cursor decide.'

  return (
    <PickerBase label="Model" htmlFor={selectId} description={description} error={null}>
      <select
        id={selectId}
        className="flex h-10 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
        value={selectedModel}
        onChange={(event) => onChange(event.target.value)}
        disabled={query.isLoading}
      >
        <option value={AUTO_MODEL_ID}>Auto (let Cursor choose)</option>
        {query.data?.models.map((model) => (
          <option key={model.id} value={model.id}>
            {model.name}
          </option>
        ))}
      </select>
    </PickerBase>
  )
}

function buildContextSnapshot(context: SingleConversationContext) {
  const { conversation } = context

  return {
    conversation: {
      id: conversation.id,
      subject: conversation.subject,
      status: conversation.status,
      assignee: conversation.assignee ? { id: conversation.assignee.id, name: conversation.assignee.name } : null,
      recipient: conversation.recipient
        ? { handle: conversation.recipient.handle, name: conversation.recipient.name }
        : null,
      tags: conversation.tags.map((tag) => ({ id: tag.id, name: tag.name })),
    },
  }
}
