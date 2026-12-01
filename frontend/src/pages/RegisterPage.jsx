import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { register } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import { useFocusAfterRender } from '../hooks/useFocusAfterRender.js'

const ROLES = [
  { value: 'student', label: 'Student', hint: 'Enroll in courses' },
  { value: 'staff', label: 'Staff', hint: 'Create and run courses' },
]

const FIELDS = ['name', 'email', 'password'] // in page order, to focus the first problem

// Something@something.something. The API checks the address properly; this only
// catches typos before sending.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The API's own rules (app/schemas.py), checked before sending: { field: message }. */
function validate({ name, email, password }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Enter your name.'
  else if (name.trim().length > 100) errors.name = 'Use 100 characters or fewer.'

  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter an email address like name@example.com.'

  // bcrypt only uses a password's first 72 bytes, so the API refuses longer ones.
  if (password.length < 8) errors.password = 'Use at least 8 characters.'
  else if (new TextEncoder().encode(password).length > 72) errors.password = 'Use a shorter password (72 bytes at most).'

  return errors
}

export default function RegisterPage() {
  const { user } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState(false)
  const focusAfterRender = useFocusAfterRender()

  // Already logged in: nothing to register.
  if (user) return <Navigate to="/" replace />

  /** An onChange handler that copies one field's value into the form state. */
  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError(null)
    const errors = validate(form)
    setFieldErrors(errors)
    const firstProblem = FIELDS.find((field) => errors[field])
    if (firstProblem) {
      focusAfterRender(firstProblem)
      return
    }

    setSubmitting(true)
    try {
      await register({ ...form, name: form.name.trim(), email: form.email.trim() })
      setCreated(true)
      focusAfterRender('go-to-login')
    } catch (err) {
      if (err.code === 'EMAIL_TAKEN') {
        setFieldErrors({ email: err.message })
        focusAfterRender('email')
      } else {
        setFormError(err.message)
        focusAfterRender('register-submit')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (created) {
    return (
      <div className="mx-auto max-w-sm">
        <h1 className="type-title">Register</h1>
        <div className="mt-6 space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <Alert kind="success">Account created. Wait for admin approval before logging in.</Alert>
          <Button id="go-to-login" to="/login" className="w-full">
            Go to log in
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="type-title">Register</h1>
      <p className="type-body mt-2">New accounts can log in once an admin approves them.</p>

      {/* noValidate: the browser's own pop-ups are replaced by the messages under each field. */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
      >
        <fieldset disabled={submitting} className="min-w-0 space-y-4">
          <Alert>{formError}</Alert>

          <TextField
            id="name"
            label="Full name"
            autoComplete="name"
            required
            value={form.name}
            onChange={update('name')}
            error={fieldErrors.name}
          />
          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={update('email')}
            error={fieldErrors.email}
          />
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            hint="At least 8 characters."
            value={form.password}
            onChange={update('password')}
            error={fieldErrors.password}
          />

          <fieldset>
            <legend className="type-body font-medium">Account type</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {ROLES.map((role) => (
                <label
                  key={role.value}
                  className="flex min-h-11 cursor-pointer items-start gap-2 rounded-md border border-slate-500 bg-white px-4 py-2 hover:border-slate-600 has-checked:border-brand-800 has-checked:bg-brand-50 has-disabled:cursor-not-allowed has-disabled:bg-slate-100"
                >
                  <input
                    type="radio"
                    name="role"
                    value={role.value}
                    checked={form.role === role.value}
                    onChange={update('role')}
                    className="mt-1 size-4 accent-brand-800"
                  />
                  <span>
                    <span className="block font-medium text-slate-900">{role.label}</span>
                    <span className="type-caption block">{role.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <Button id="register-submit" type="submit" loading={submitting} className="w-full">
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>
        </fieldset>
      </form>

      <p className="type-body mt-4 text-center">
        Already have an account?{' '}
        <Link to="/login" className="link">
          Log in
        </Link>
      </p>
    </div>
  )
}
