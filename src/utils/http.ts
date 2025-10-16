export function jsonResponse(data: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  return new Response(JSON.stringify(data), {
    ...init,
    headers,
  })
}

export function errorResponse(message: string, init?: ResponseInit) {
  return jsonResponse({ error: message }, { status: 500, ...init })
}

export function validationErrorResponse(errors: unknown, message = 'Validation failed') {
  return jsonResponse(
    {
      error: message,
      details: errors,
    },
    { status: 422 },
  )
}

export function unauthorizedResponse(message = 'Not authenticated') {
  return jsonResponse({ error: message }, { status: 401 })
}

export function badGatewayResponse(message = 'Upstream service failed', details?: unknown) {
  return jsonResponse(
    {
      error: message,
      details,
    },
    { status: 502 },
  )
}


