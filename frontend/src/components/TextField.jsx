const FIELD_CLASSES =
  'mt-1 block min-h-11 w-full rounded-md border border-slate-500 bg-white px-4 text-base text-slate-900 shadow-sm placeholder:text-slate-500 hover:not-disabled:not-aria-invalid:border-slate-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600 aria-invalid:border-red-600 sm:text-sm'

/**
 * A labelled input, 44px tall; a <select> when options ([{ value, label }]) are
 * given; or a <textarea> when multiline is set (rows sets its height). Every
 * other prop (type, value, onChange, required, disabled, ...) goes straight to
 * the field.
 *
 * - hint: help text under the field.
 * - error: a message about this field, shown instead of the hint. It turns the
 *   border red, marks the field invalid for screen readers, and is linked to the field.
 */
export default function TextField({ id, label, hint, error, options, multiline = false, ...fieldProps }) {
  const errorId = error ? `${id}-error` : null
  // An error replaces the hint: it already says what to fix, so showing both repeats itself.
  const hintId = hint && !error ? `${id}-hint` : null
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined
  const shared = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    ...fieldProps,
    // 16px text on phones (iOS zooms into smaller fields), 14px from the sm breakpoint up.
    // A textarea's text starts at the top, so it gets padding there too.
    className: multiline ? `${FIELD_CLASSES} py-2` : FIELD_CLASSES,
  }

  let field
  if (options) {
    field = (
      <select {...shared}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    )
  } else if (multiline) {
    field = <textarea {...shared} />
  } else {
    field = <input {...shared} />
  }

  return (
    <div>
      <label htmlFor={id} className="type-body block font-medium">
        {label}
      </label>
      {field}
      {error && (
        <p id={errorId} className="type-caption mt-1 text-red-700">
          {error}
        </p>
      )}
      {hintId && (
        <p id={hintId} className="type-caption mt-1">
          {hint}
        </p>
      )}
    </div>
  )
}
