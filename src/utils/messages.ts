import TurndownService from 'turndown'

import type {
  ApplicationComment,
  ApplicationCommentList,
  ApplicationMessage,
  ApplicationMessageList,
  ApplicationPaginationToken,
  SingleConversationContext,
} from '@frontapp/plugin-sdk'

export interface ConversationMessagePayload extends BaseConversationEntryPayload {
  type: 'public'
}

export interface ConversationCommentPayload extends BaseConversationEntryPayload {
  type: 'internal'
}

export type ConversationEntryPayload = ConversationCommentPayload | ConversationMessagePayload

export interface ConversationEntryAuthor {
  role: 'team' | 'customer'
  name: string | undefined
  handle: string | undefined
}

export interface BaseConversationEntryPayload {
  date: string
  type: 'internal' | 'public'
  author: ConversationEntryAuthor
  content: string | undefined
}

const turndown = new TurndownService({ codeBlockStyle: 'fenced' })

const STYLE_TAG_REGEX = /<style\b[^>]*>[\s\S]*?<\/style>/gi
const MULTIPLE_NEWLINES_REGEX = /\n{3,}/g

function stripStyleTags(html: string) {
  return html.replace(STYLE_TAG_REGEX, '')
}

function convertHtmlToMarkdown(html: string) {
  const withoutStyles = stripStyleTags(html)
  const markdown = turndown.turndown(withoutStyles)
  const trimmed = markdown.trim()
  return trimmed.replace(MULTIPLE_NEWLINES_REGEX, '\n\n')
}

async function listAllMessages(context: SingleConversationContext) {
  const messages: ApplicationMessage[] = []
  let nextPage: ApplicationPaginationToken | undefined

  do {
    const page: ApplicationMessageList = await context.listMessages(nextPage)
    messages.push(...page.results)
    nextPage = page.nextPageToken
  } while (nextPage)

  return messages
}

async function listAllComments(context: SingleConversationContext) {
  const comments: ApplicationComment[] = []
  let nextPage: ApplicationPaginationToken | undefined

  do {
    const page: ApplicationCommentList = await context.listComments(nextPage)
    comments.push(...page.results)
    nextPage = page.nextPageToken
  } while (nextPage)

  return comments
}

function convertBodyToMarkdown(message: ApplicationMessage) {
  const content = message.content
  if (!content) {
    return undefined
  }
  if (content.type === 'text') {
    return content.body
  }
  if (!content.body) {
    return undefined
  }

  const markdown = convertHtmlToMarkdown(content.body)

  return markdown === '' ? undefined : markdown
}

export async function buildConversationMessages(context: SingleConversationContext): Promise<ConversationEntryPayload[]> {
  const [messages, comments] = await Promise.all([listAllMessages(context), listAllComments(context)])

  const messagePayloads: ConversationMessagePayload[] = messages.map((message) => ({
    date: message.date.toISOString(),
    type: 'public',
    author: {
      role: message.status === 'outbound' ? 'team' : 'customer',
      name: message.from?.name ?? message.from?.handle ?? undefined,
      handle: message.from?.handle ?? undefined,
    },
    content: convertBodyToMarkdown(message),
  }))

  const commentPayloads: ConversationCommentPayload[] = comments.map((comment) => ({
    date: comment.createdAt.toISOString(),
    type: 'internal',
    author: {
      role: 'team',
      name: comment.author.name,
      handle: comment.author.username ?? undefined,
    },
    content: comment.content?.body ? convertHtmlToMarkdown(comment.content.body) : undefined,
  }))

  return [...messagePayloads, ...commentPayloads]
    .filter((entry) => Boolean(entry.author.name) || Boolean(entry.content))
    .sort((first, second) => (first.date < second.date ? -1 : first.date > second.date ? 1 : 0))
}
