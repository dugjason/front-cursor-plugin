import { parse, serialize } from 'cookie'

const COOKIE_NAME = process.env.COOKIE_NAME || 'cursor_session'

const THIRTY_DAYS = 60 * 60 * 24 * 30

export function createSessionCookie(value: string) {
  return serialize(COOKIE_NAME, value, {
    httpOnly: true,
    path: '/',
    maxAge: THIRTY_DAYS,
    sameSite: 'none',
    secure: true,
  })
}

export function clearSessionCookie() {
  return serialize(COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    maxAge: 0,
    sameSite: 'none',
    secure: true,
  })
}

export function readSessionCookie(cookieHeader: string | null | undefined) {
  if (!cookieHeader) {
    return null
  }

  const cookies = parse(cookieHeader)
  return cookies[COOKIE_NAME] ?? null
}
