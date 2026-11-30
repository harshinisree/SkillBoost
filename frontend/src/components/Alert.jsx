const KINDS = {
  error: { role: 'alert', className: 'border-red-200 bg-red-50 text-red-800' },
  success: { role: 'status', className: 'border-green-200 bg-green-50 text-green-800' },
  info: { role: 'status', className: 'border-sky-200 bg-sky-50 text-sky-800' },
}

/** A message box. Renders nothing when there is no message to show. */
export default function Alert({ kind = 'error', children }) {
  if (!children) return null
  const { role, className } = KINDS[kind]
  // wrap-break-word: a long email or URL wraps instead of overflowing on phones.
  return (
    <div role={role} className={`type-body rounded-md border px-4 py-2 wrap-break-word ${className}`}>
      {children}
    </div>
  )
}
