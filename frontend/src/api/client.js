/**
 * The one place that talks to the SkillBoost API.
 *
 * apiFetch() adds the base URL and the saved token, sends JSON, and turns every
 * failed response into an ApiError carrying the API's own { code, message },
 * so pages can show error.message to the user as it is.
 */

// Development: "/api", which the Vite dev server forwards to the API (see vite.config.js).
// Production: the API's full URL, fixed at build time.
const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

export const TOKEN_STORAGE_KEY = 'skillboost.token'

/** A failed API call. code is the API's error code, e.g. "COURSE_FULL". */
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status // HTTP status, or 0 when the server could not be reached
    this.code = code
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

/** Save the token, or forget it when given null. */
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token)
  else localStorage.removeItem(TOKEN_STORAGE_KEY)
}

let unauthorizedHandler = null

/**
 * Register what to do when the API rejects our token (AuthProvider logs out).
 * It is a callback so that this file does not depend on React.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

/**
 * Call the API. Resolves with the parsed JSON body, or null for 204 No Content.
 * Rejects with an ApiError for any non-2xx status or network failure.
 *
 *   apiFetch('/courses', { query: { page: 2, q: 'sql' } })
 *   apiFetch('/enrollments', { method: 'POST', body: { course_id: 3 } })
 */
export async function apiFetch(path, { method = 'GET', body, query } = {}) {
  const token = getToken()
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(BASE_URL + path + toQueryString(query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    // fetch only rejects when no response arrived at all: offline, DNS, CORS.
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Check your connection and try again.')
  }

  if (response.status === 204) return null
  const data = await readJson(response)

  if (response.ok) {
    if (data === undefined) {
      throw new ApiError(response.status, 'BAD_RESPONSE', 'The server sent a response this app could not read.')
    }
    return data
  }

  // A 401 for a request that carried our current token means the session is over
  // (expired, or the account is gone). A 401 without a token, such as a wrong
  // password on the login form, is just an error to show. The second check skips
  // a stale reply if you logged in again while this request was on its way.
  if (response.status === 401 && token && token === getToken()) {
    unauthorizedHandler?.()
  }
  throw toApiError(response.status, data)
}

/** Build an ApiError from an error body in the API's format: {"error": {"code", "message"}}. */
function toApiError(status, data) {
  const error = data?.error
  if (typeof error?.message === 'string') {
    return new ApiError(status, String(error.code ?? 'ERROR'), error.message)
  }
  // Not the API's format: probably a proxy or gateway answering for it.
  const message =
    status >= 500
      ? 'The server is not responding right now. Please try again in a moment.'
      : `Request failed (HTTP ${status}).`
  return new ApiError(status, `HTTP_${status}`, message)
}

/** The response body parsed as JSON, or undefined if it is empty or not JSON. */
async function readJson(response) {
  try {
    const text = await response.text()
    return text ? JSON.parse(text) : undefined
  } catch {
    return undefined
  }
}

/** { page: 2, q: '' } -> "?page=2". Empty values are left out. */
function toQueryString(query = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}
