/** A loading indicator. The label is visible text, so screen readers announce it too. */
export default function Spinner({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex items-center gap-2 py-6 text-sm text-slate-500">
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600"
      />
      {label}
    </div>
  )
}
