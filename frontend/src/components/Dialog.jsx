import { useCallback, useId } from 'react'

/**
 * A modal dialog, built on the browser's own <dialog> element. Its showModal()
 * gives a modal everything it needs, with no library:
 * - the rest of the page can't be clicked, tabbed to, or read by screen readers;
 * - Esc asks to close it;
 * - it is drawn above everything else, over a dimmed backdrop.
 *
 * Render it to open it; stop rendering it to close it:
 *
 *   {editing && (
 *     <Dialog id="course-form" title="Edit course" onClose={() => setEditing(false)}>
 *       ...
 *     </Dialog>
 *   )}
 *
 * - onClose: runs when the person presses Esc, so the caller can stop rendering it.
 * - canClose: false makes Esc do nothing (while saving, for example).
 *
 * Focus starts on the first field or button inside. Moving it back afterwards
 * (usually to the button that opened the dialog) is up to the caller.
 */
export default function Dialog({ id, title, onClose, canClose = true, children }) {
  // A unique id from React for the title, so it can never clash with an id inside
  // the dialog (a "title" field, say) and steal its label.
  const titleId = useId()
  const open = useCallback((dialog) => {
    // In development, React's StrictMode attaches every ref twice: open it only once.
    if (!dialog || dialog.open) return
    dialog.showModal()
    dialog.querySelector('input, select, textarea, button')?.focus()
  }, [])

  function handleCancel(event) {
    // Esc. The browser would close the dialog itself; instead React closes it,
    // by no longer rendering it, so what is on screen always matches the state.
    event.preventDefault()
    if (canClose) onClose()
  }

  return (
    <dialog
      ref={open}
      id={id}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      // The browser can still close it (Esc pressed twice in a row ignores
      // preventDefault). Keep the state in step when that happens.
      onClose={onClose}
      className="type-body m-auto w-[calc(100%-2rem)] max-w-lg overscroll-contain rounded-lg bg-white p-4 shadow-xl backdrop:bg-slate-900/50 sm:p-6"
    >
      <h2 id={titleId} className="type-section">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </dialog>
  )
}
