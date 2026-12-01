import { Link } from 'react-router'

const VARIANTS = {
  primary: 'bg-brand-800 text-white shadow-sm hover:not-disabled:bg-brand-900',
  secondary: 'border border-slate-300 bg-white text-slate-700 shadow-sm hover:not-disabled:bg-slate-50',
  danger: 'bg-red-600 text-white shadow-sm hover:not-disabled:bg-red-700',
  'danger-outline': 'border border-red-300 bg-white text-red-700 shadow-sm hover:not-disabled:bg-red-50',
  ghost: 'text-slate-600 hover:not-disabled:bg-slate-100 hover:not-disabled:text-slate-900',
}

// 44px tall so it is easy to tap. Disabled buttons fade, except while loading:
// then the label (e.g. "Logging in…") is a status people need to read.
// Only text and background colors animate: Tailwind's transition-colors would also
// fade the focus outline in, leaving it invisible for its first frames.
const BASE =
  'type-body inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-medium transition-[color,background-color] disabled:cursor-not-allowed disabled:not-aria-busy:opacity-60 aria-busy:cursor-wait'

/**
 * A styled button in one of five looks: primary (the page's main action),
 * secondary, danger (confirms something that can't be undone), danger-outline
 * (starts one, like Delete in a list), and ghost (quiet, like Log out).
 *
 * - type defaults to "button", so it never submits a form by accident.
 * - loading disables it, tells screen readers it is busy, and shows a spinner.
 * - to renders a router link that looks like a button, for actions that navigate.
 *
 * Other props (onClick, ...) go straight to the element.
 */
export default function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  to,
  className = '',
  children,
  ...props
}) {
  const classes = `${BASE} ${VARIANTS[variant]} ${className}`

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classes}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      )}
      {children}
    </button>
  )
}
