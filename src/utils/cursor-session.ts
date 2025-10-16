import { decrypt } from '@/utils/crypto'
import { readSessionCookie } from '@/utils/cookie'
import { unauthorizedResponse } from '@/utils/http'

type CursorTokenHandler = (token: string) => Promise<Response> | Response

export async function withCursorToken(request: Request, handler: CursorTokenHandler): Promise<Response> {
  const encryptedSession = readSessionCookie(request.headers.get('cookie'))
  if (!encryptedSession) {
    return unauthorizedResponse()
  }

  let token: string
  try {
    token = decrypt(encryptedSession)
  } catch (error) {
    console.error('Failed to decrypt Cursor session token', error)
    return unauthorizedResponse()
  }

  return handler(token)
}

