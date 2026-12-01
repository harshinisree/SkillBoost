import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getToken } from '../api/client.js'
import { mockApi } from '../test/api.js'
import { loginAs, makeToken, submitLoginForm } from '../test/auth.js'
import { renderApp } from '../test/renderApp.jsx'

const currentPath = () => screen.getByTestId('current-path').textContent
const studentLogin = { body: { access_token: makeToken({ id: 3, role: 'student' }) } }

describe('protected routes (RequireRole)', () => {
  it('logged out: a protected page sends you to the login page, without loading anything', async () => {
    const api = mockApi({})
    renderApp('/my-enrollments')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(currentPath()).toBe('/login')
    expect(api.calls).toEqual([])
  })

  it('after logging in, you come back to the page you asked for', async () => {
    mockApi({ 'POST /auth/login': studentLogin, 'GET /enrollments/me': { body: { items: [] } } })
    const user = userEvent.setup()
    renderApp('/my-enrollments')

    await submitLoginForm(user)

    expect(await screen.findByRole('heading', { name: 'My enrollments' })).toBeInTheDocument()
    expect(currentPath()).toBe('/my-enrollments')
  })

  it("…unless the new account can't open it: a student who logged in from /admin/pending lands on Courses", async () => {
    mockApi({
      'POST /auth/login': studentLogin,
      'GET /courses': { body: { items: [], page: 1, per_page: 8, total: 0 } },
      'GET /enrollments/me': { body: { items: [] } },
    })
    const user = userEvent.setup()
    renderApp('/admin/pending')

    await submitLoginForm(user)

    expect(await screen.findByRole('heading', { name: 'Courses' })).toBeInTheDocument()
    expect(currentPath()).toBe('/courses')
  })

  it('logged in with the wrong role: says so, and never loads the page', async () => {
    loginAs({ id: 3, role: 'student' })
    const api = mockApi({})
    renderApp('/admin/pending')

    expect(await screen.findByRole('heading', { name: "You can't open this page" })).toBeInTheDocument()
    expect(currentPath()).toBe('/admin/pending')
    expect(api.calls).toEqual([])
  })

  it('an expired token counts as logged out, and is thrown away', async () => {
    loginAs({ id: 3, role: 'student', expiresIn: -60 })
    mockApi({})
    renderApp('/courses')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })
})
