/**
 * A loading indicator. The label is visible text, so screen readers announce it
 * too. With "reduce motion" switched on, the circle stops spinning.
 */
export default function Spinner({ label = 'Loading…' }) {
  return (
    <div role="status" className="type-body flex items-center gap-2 py-6">
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600 motion-reduce:animate-none"
      />
      {label}
    </div>
  )
}
