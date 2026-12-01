import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { getToken } from '../api/client.js'
import AuthProvider from '../auth/AuthProvider.jsx'
import { apiError, mockApi } from '../test/api.js'
import { makeToken, submitLoginForm } from '../test/auth.js'
import LoginPage from './LoginPage.jsx'

/** The login page, plus a stand-in home page to land on after logging in. */
function renderLoginPage() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<h1>Home page</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  it('sends the email and password, saves the token, and leaves the login page', async () => {
    const token = makeToken({ id: 3, role: 'student' })
    const api = mockApi({ 'POST /auth/login': { body: { access_token: token, token_type: 'Bearer', expires_in: 3600 } } })
    const user = userEvent.setup()
    renderLoginPage()

    await submitLoginForm(user, 'ravi@skillboost-demo.com', 'DemoPass123!')

    expect(await screen.findByRole('heading', { name: 'Home page' })).toBeInTheDocument()
    expect(api.calls).toEqual([
      expect.objectContaining({
        method: 'POST',
        path: '/auth/login',
        body: { email: 'ravi@skillboost-demo.com', password: 'DemoPass123!' },
      }),
    ])
    expect(getToken()).toBe(token)
  })

  it('while waiting for the API: says "Logging in…" and locks the form', async () => {
    let answer
    mockApi({ 'POST /auth/login': () => new Promise((resolve) => (answer = resolve)) })
    const user = userEvent.setup()
    renderLoginPage()

    await submitLoginForm(user)

    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
    expect(screen.getByLabelText('Email')).toBeDisabled()
    expect(screen.getByLabelText('Password')).toBeDisabled()

    answer({ body: { access_token: makeToken({ id: 3, role: 'student' }) } })
    expect(await screen.findByRole('heading', { name: 'Home page' })).toBeInTheDocument()
  })

  it.each([
    [401, 'UNAUTHORIZED', 'Invalid email or password.'],
    [403, 'FORBIDDEN', 'Your account is waiting for admin approval.'],
    [429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait a minute and try again.'],
  ])("a %i shows the API's message and puts the cursor back in Password", async (status, code, message) => {
    mockApi({ 'POST /auth/login': { status, body: apiError(code, message) } })
    const user = userEvent.setup()
    renderLoginPage()

    await submitLoginForm(user, 'anu@skillboost-demo.com', 'not-the-password')

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    await waitFor(() => expect(screen.getByLabelText('Password')).toHaveFocus())
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
    expect(getToken()).toBeNull()
  })
})
