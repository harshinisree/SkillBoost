import { createContext, useContext } from 'react'

/**
 * Who is logged in, shared with the whole app: { user, notice, login, logout }.
 * user is { id, role } or null. <AuthProvider> supplies the value.
 */
export const AuthContext = createContext(null)

/** Read the auth state from any component inside <AuthProvider>. */
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth() must be used inside <AuthProvider>.')
  return auth
}
