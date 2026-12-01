import { useCallback, useEffect, useState } from 'react'

/**
 * Move keyboard focus to an element, by id, once React has re-rendered.
 *
 * Needed when an action disables or removes the element that had focus: a
 * button that is disabled while loading, or a row that disappears. Without it,
 * focus falls back to the page body and keyboard users lose their place.
 *
 *   const focusAfterRender = useFocusAfterRender()
 *   focusAfterRender('email') // focuses #email after the next render
 */
export function useFocusAfterRender() {
  const [request, setRequest] = useState(null)

  useEffect(() => {
    if (request) document.getElementById(request.id)?.focus()
  }, [request])

  // A new object every time, so asking for the same id twice still runs the effect.
  return useCallback((id) => setRequest({ id }), [])
}
