import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'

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

const GUEST_LINKS = [
  { to: '/login', label: 'Log in' },
  { to: '/register', label: 'Register' },
]

/** The frame around every page: a header with navigation, then the page itself. */
export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = user ? (LINKS_BY_ROLE[user.role] ?? []) : GUEST_LINKS

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-semibold">
            <img src="/favicon.svg" alt="" className="size-6" />
            SkillBoost
          </Link>

          {/* Phones: the links get their own row under the logo. Wider screens: one row. */}
          <nav aria-label="Main" className="order-last flex w-full gap-5 text-sm sm:order-none sm:w-auto">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  isActive ? 'font-medium text-indigo-600' : 'text-slate-600 hover:text-slate-900'
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {user && (
            <div className="ml-auto flex items-center gap-3 text-sm">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 capitalize">
                {user.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="font-medium text-slate-600 hover:text-slate-900"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}
