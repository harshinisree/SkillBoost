/**
 * Read the claims inside a JWT, without verifying it.
 *
 * A JWT is three base64url parts: "header.payload.signature". Only the API can
 * check the signature, because only it holds the secret. The browser just reads
 * the payload to know who is logged in. That is safe because the result only
 * shapes the UI: the API checks the token again on every request.
 *
 * Returns null for anything that is not a well-formed token.
 */
export function decodeToken(token) {
  try {
    const payload = token.split('.')[1]
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

/**
 * The user a token describes, as { id, role }, or null if the token is missing,
 * unreadable, or expired.
 *
 * The API puts the user id in "sub" as a string ("5") but sends course.staff_id
 * as a number (5), so the id is converted to a number here, once.
 */
export function userFromToken(token, now = Date.now()) {
  const claims = token ? decodeToken(token) : null
  if (!claims || typeof claims.role !== 'string') return null

  const id = Number(claims.sub)
  if (!Number.isInteger(id)) return null

  // exp is in seconds; Date.now() is in milliseconds.
  if (typeof claims.exp === 'number' && claims.exp * 1000 <= now) return null

  return { id, role: claims.role }
}
