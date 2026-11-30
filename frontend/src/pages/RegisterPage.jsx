import { Link } from 'react-router'

/** Phase 1 placeholder. Phase 2 adds the sign-up form. */
export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="type-title">Register</h1>
      <p className="type-body mt-2">The sign-up form arrives in Phase 2.</p>

      <p className="type-body mt-4 text-center">
        Already have an account?{' '}
        <Link to="/login" className="link">
          Log in
        </Link>
      </p>
    </div>
  )
}
