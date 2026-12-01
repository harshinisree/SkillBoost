import { screen } from '@testing-library/react'
import { TOKEN_STORAGE_KEY } from '../api/client.js'

const base64url = (value) =>
  btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/**
 * A token shaped like the API's: "header.payload.signature", with the user id
 * in "sub" as a string, as the API sends it. The signature is fake; the app
 * never checks it (only the API can).
 * expiresIn is in seconds; a negative number gives an expired token.
 */
export function makeToken({ id, role, expiresIn = 3600 }) {
  const exp = Math.floor(Date.now() / 1000) + expiresIn
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ sub: String(id), role, exp })}.signature`
}

/** Start the test logged in, like a returning visitor: with a saved token. */
export function loginAs(user) {
  localStorage.setItem(TOKEN_STORAGE_KEY, makeToken(user))
}

/** Type into the login form and press Log in, as a person would. user comes from userEvent.setup(). */
export async function submitLoginForm(user, email = 'ravi@skillboost-demo.com', password = 'DemoPass123!') {
  await user.type(await screen.findByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Log in' }))
}
