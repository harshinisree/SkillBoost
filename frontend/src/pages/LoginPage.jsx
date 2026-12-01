import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import { useFocusAfterRender } from '../hooks/useFocusAfterRender.js'

export default function LoginPage() {
  const { user, notice, login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const focusAfterRender = useFocusAfterRender()

  // Logged in, just now or already: go back to the page that sent us here if this
  // account may open it (after a log out, the next person may have another role),
  // otherwise to this account's home page.
  if (user) {
    const { from, roles } = location.state ?? {}
    const canReturn = from && (!roles || roles.includes(user.role))
    return <Navigate to={canReturn ? from : '/'} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault() // handle the form here instead of the browser reloading the page
    setError(null)
    setSubmitting(true)
    try {
      await login(email, password)
      // Success sets the user, so this page re-renders and the block above redirects.
    } catch (err) {
      // The API's own message: wrong login (401), awaiting approval (403), too many tries (429).
      setError(err.message)
      setSubmitting(false)
      // Logging in disabled every field, which took keyboard focus away. Put the
      // cursor back in the password field so the user can retry straight away.
      focusAfterRender('password')
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="type-title">Log in</h1>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
      >
        {/* Disabling the fieldset disables every field and button inside it. */}
        <fieldset disabled={submitting} className="min-w-0 space-y-4">
          {notice && !error && <Alert kind="info">{notice}</Alert>}
          <Alert>{error}</Alert>

          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <Button type="submit" loading={submitting} className="w-full">
            {submitting ? 'Logging in…' : 'Log in'}
          </Button>
        </fieldset>
      </form>

      <p className="type-body mt-4 text-center">
        No account yet?{' '}
        <Link to="/register" className="link">
          Register
        </Link>
      </p>
    </div>
  )
}
