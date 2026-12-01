// Runs before every test file (see "test" in vite.config.js).
import '@testing-library/jest-dom/vitest' // DOM matchers: toBeInTheDocument, toHaveFocus, ...
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom loads no CSS and does no layout. In a browser, .sr-only (position:
// absolute) turns a <span> into a block, and a block counts as a separate word in
// a button's accessible name: Chrome reads <button>Edit<span class="sr-only">
// Flask</span></button> as "Edit Flask" (checked in its accessibility tree).
// Without this rule, Testing Library would compute "EditFlask".
const style = document.createElement('style')
style.textContent = '.sr-only { display: block; }'
document.head.append(style)

afterEach(() => {
  cleanup() // unmount whatever the test rendered
  vi.unstubAllGlobals() // put the real fetch back
  localStorage.clear() // the next test starts logged out
})
