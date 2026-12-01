import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'
import Button from './Button.jsx'

const LINKS_BY_ROLE = {
  student: [
    { to: '/courses', label: 'Courses' },
    { to: '/my-enrollments', label: 'My enrollments' },
  ],
  staff: [{ to: '/courses', label: 'Courses' }],
  admin: [
    { to: '/admin/pending', label: 'Pending users' },
    { to: '/courses', label: 'Courses' },
  ],
}

/**
 * The frame around every page: a header with navigation, then the page itself.
 * Logged-out visitors see only the logo; the login and register pages link to
 * each other.
 */
export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = user ? (LINKS_BY_ROLE[user.role] ?? []) : []

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="type-body page-background min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 px-4 py-2">
          <Link to="/" className="type-section -ml-2 flex min-h-11 items-center gap-2 rounded-md px-2">
            <img src="/favicon.svg" alt="" className="size-6" />
            SkillBoost
          </Link>

          {/* Phones: the links get their own row under the logo. Wider screens: one row. */}
          {links.length > 0 && (
            <nav
              aria-label="Main"
              className="order-last -mx-2 flex w-full gap-2 sm:order-none sm:mx-0 sm:w-auto"
            >
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} className={navLinkClasses}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          )}

          {user && (
            <div className="ml-auto flex items-center gap-2">
              <span className="type-caption rounded-full bg-slate-100 px-2 font-medium capitalize">
                {user.role}
              </span>
              <Button variant="ghost" onClick={handleLogout}>
                Log out
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  )
}

/** The current page's link gets a 2px bar underneath as well as a color change. */
function navLinkClasses({ isActive }) {
  const base = 'flex min-h-11 items-center border-b-2 px-2 font-medium'
  return isActive
    ? `${base} border-brand-800 text-brand-800`
    : `${base} border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900`
}
