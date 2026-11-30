/**
 * A labelled input. Every other prop (type, value, onChange, required, ...) goes
 * straight to the <input>. hint is optional help text shown under the field.
 */
export default function TextField({ id, label, hint, ...inputProps }) {
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {/* text-base on phones: iOS zooms into inputs with text smaller than 16px. */}
      <input
        id={id}
        aria-describedby={hintId}
        {...inputProps}
        className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-hidden sm:text-sm"
      />
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  )
}
