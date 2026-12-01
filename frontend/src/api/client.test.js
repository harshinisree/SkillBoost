import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiError } from '../test/api.js'
import { ApiError, apiFetch, setToken, setUnauthorizedHandler } from './client.js'

/** Make fetch answer with this status and body: text as it is, anything else as JSON. */
function answerWith(status, body) {
  const text = body === undefined || typeof body === 'string' ? body : JSON.stringify(body)
  const fetch = vi.fn().mockResolvedValue(new Response(text ?? null, { status }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

afterEach(() => setUnauthorizedHandler(null))

describe('apiFetch: a failed response becomes an ApiError', () => {
  it("keeps the API's own code and message, e.g. 409 COURSE_FULL", async () => {
    answerWith(409, apiError('COURSE_FULL', 'This course has no seats left.'))

    const error = await apiFetch('/enrollments', { method: 'POST', body: { course_id: 9 } }).catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, code: 'COURSE_FULL', message: 'This course has no seats left.' })
  })

  it.each([
    [502, '<html>Bad Gateway</html>', 'The server is not responding right now. Please try again in a moment.'],
    [500, undefined, 'The server is not responding right now. Please try again in a moment.'],
    [413, 'Payload Too Large', 'Request failed (HTTP 413).'],
  ])('a %i that is not in the API format (a proxy answering) still gets a readable message', async (status, body, message) => {
    answerWith(status, body)

    await expect(apiFetch('/courses')).rejects.toMatchObject({ status, code: `HTTP_${status}`, message })
  })

  it('no response at all (offline, server down) is NETWORK_ERROR with status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(apiFetch('/courses')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Could not reach the server. Check your connection and try again.',
    })
  })

  it('a success whose body is not JSON is BAD_RESPONSE, not a crash', async () => {
    answerWith(200, 'OK')

    await expect(apiFetch('/courses')).rejects.toMatchObject({ status: 200, code: 'BAD_RESPONSE' })
  })
})

describe('apiFetch: a successful response', () => {
  it('resolves with the parsed JSON', async () => {
    answerWith(200, { items: [], total: 0 })

    await expect(apiFetch('/courses')).resolves.toEqual({ items: [], total: 0 })
  })

  it('resolves with null for 204 No Content', async () => {
    answerWith(204)

    await expect(apiFetch('/enrollments/3', { method: 'DELETE' })).resolves.toBeNull()
  })
})

describe('apiFetch: the request', () => {
  it('sends the saved token, a JSON body, and only the query values that are set', async () => {
    setToken('saved-token')
    const fetch = answerWith(201, { id: 1 })

    await apiFetch('/courses', { method: 'POST', body: { title: 'SQL' }, query: { page: 2, q: '', sort: undefined } })

    const [url, options] = fetch.mock.calls[0]
    expect(url).toMatch(/\/courses\?page=2$/)
    expect(options).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ title: 'SQL' }),
      headers: { Authorization: 'Bearer saved-token', 'Content-Type': 'application/json' },
    })
  })
})

describe('apiFetch: 401 Unauthorized', () => {
  it('for our current token: the session is over, so the app is told to log out', async () => {
    const logout = vi.fn()
    setUnauthorizedHandler(logout)
    setToken('expired-token')
    answerWith(401, apiError('UNAUTHORIZED', 'Token has expired.'))

    await expect(apiFetch('/courses')).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' })
    expect(logout).toHaveBeenCalledOnce()
  })

  it('with no token (a wrong password on the login form): just an error to show', async () => {
    const logout = vi.fn()
    setUnauthorizedHandler(logout)
    answerWith(401, apiError('UNAUTHORIZED', 'Invalid email or password.'))

    await expect(apiFetch('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
      message: 'Invalid email or password.',
    })
    expect(logout).not.toHaveBeenCalled()
  })

  it('for a token replaced while the request was out (logged in again): ignored', async () => {
    const logout = vi.fn()
    setUnauthorizedHandler(logout)
    setToken('old-token')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        setToken('new-token') // the user logged in again before this reply arrived
        return new Response(JSON.stringify(apiError('UNAUTHORIZED', 'Invalid token.')), { status: 401 })
      }),
    )

    await expect(apiFetch('/courses')).rejects.toMatchObject({ status: 401 })
    expect(logout).not.toHaveBeenCalled()
  })
})
