import { vi } from 'vitest'

/**
 * Replace fetch with a fake API for one test. Routes are keyed "METHOD /path",
 * the path without the /api prefix or the query string:
 *
 *   const api = mockApi({
 *     'GET /courses': { body: { items: [], page: 1, per_page: 8, total: 0 } },
 *     'POST /enrollments': { status: 409, body: { error: { code: 'COURSE_FULL', message: '...' } } },
 *     'POST /auth/login': () => new Promise(...),  // a function can answer later
 *   })
 *
 * A route is { status = 200, body }, or a function returning one (or a promise
 * of one). A request with no route gets a 404 whose message names it, so a
 * missing route shows up on screen in the test's output. Nothing ever reaches
 * a real server.
 *
 * api.calls records every request in order: { method, path, query, body, headers }.
 */
export function mockApi(routes) {
  const calls = []

  const fetch = vi.fn(async (url, options = {}) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost')
    const request = {
      method: options.method ?? 'GET',
      path: pathname.replace(/^\/api/, ''),
      query: Object.fromEntries(searchParams),
      body: options.body ? JSON.parse(options.body) : undefined,
      headers: options.headers ?? {},
    }
    calls.push(request)

    const route = routes[`${request.method} ${request.path}`]
    const { status = 200, body } = route
      ? await (typeof route === 'function' ? route(request) : route)
      : { status: 404, body: { error: { code: 'NO_MOCK', message: `No mock for ${request.method} ${request.path}` } } }

    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })

  vi.stubGlobal('fetch', fetch)
  return { calls, fetch }
}

/** The API's error body: {"error": {"code", "message"}}. */
export function apiError(code, message) {
  return { error: { code, message } }
}
