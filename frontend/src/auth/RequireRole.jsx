import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthContext.js'

/**
 * A layout route that guards the routes nested inside it:
 *
 *   <Route element={<RequireRole />}>                    any logged-in user
 *   <Route element={<RequireRole roles={['admin']} />}>  admins only
 *
 * Logged out: go to /login, remembering this page and who may open it, so that
 * login can come back here if the next account is allowed to.
 * Logged in with another role: say so instead of showing the page.
 *
 * This only shapes the UI. The API enforces the same rules on every request.
 */
export default function RequireRole({ roles }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    const from = location.pathname + location.search
    return <Navigate to="/login" replace state={{ from, roles }} />
  }
  if (roles && !roles.includes(user.role)) {
    return <NoAccess />
  }
  return <Outlet />
}

function NoAccess() {
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <h1 className="text-xl font-semibold">You can't open this page</h1>
      <p className="mt-2 text-sm text-slate-600">It is for a different kind of account.</p>
      <Link to="/" className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:underline">
        Go to your home page
      </Link>
    </div>
  )
}
