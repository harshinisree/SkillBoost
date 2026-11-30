/**
 * A labelled input, 44px tall. Every other prop (type, value, onChange,
 * required, disabled, ref, ...) goes straight to the <input>.
 *
 * - hint: help text under the field.
 * - error: a message about this field. It turns the border red, marks the
 *   input invalid for screen readers, and is linked to the input.
 */
export default function TextField({ id, label, hint, error, ...inputProps }) {
  const errorId = error ? `${id}-error` : null
  const hintId = hint ? `${id}-hint` : null
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label htmlFor={id} className="type-body block font-medium">
        {label}
      </label>
      {/* 16px text on phones (iOS zooms into smaller inputs), 14px from the sm breakpoint up. */}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
        className="mt-1 block min-h-11 w-full rounded-md border border-slate-500 bg-white px-4 text-base text-slate-900 shadow-sm placeholder:text-slate-500 hover:not-disabled:not-aria-invalid:border-slate-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600 aria-invalid:border-red-600 sm:text-sm"
      />
      {error && (
        <p id={errorId} className="type-caption mt-1 text-red-700">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="type-caption mt-1">
          {hint}
        </p>
      )}
    </div>
  )
}
