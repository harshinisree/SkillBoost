import { render } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../App.jsx'
import AuthProvider from '../auth/AuthProvider.jsx'

/** The router's current path, shown on the page so tests can check where the app went. */
function CurrentPath() {
  const location = useLocation()
  return <output data-testid="current-path">{location.pathname}</output>
}

/**
 * Render the whole app (routes, guards, layout) at a URL, the way main.jsx does,
 * but with a router that keeps its history in memory instead of the address bar.
 */
export function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
        <CurrentPath />
      </AuthProvider>
    </MemoryRouter>,
  )
}
