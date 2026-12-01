import { useCallback, useEffect, useMemo, useState } from 'react'
import { getToken, setToken, setUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../api/client.js'
import { login as requestToken } from '../api/endpoints.js'
import { AuthContext } from './AuthContext.js'
import { userFromToken } from './jwt.js'

const SESSION_EXPIRED = 'Your session has expired. Please log in again.'

/** The user from the saved token. An expired or unreadable token is thrown away. */
function restoreUser() {
  const user = userFromToken(getToken())
  if (!user) setToken(null)
  return user
}

/**
 * Keeps track of who is logged in and shares it with every component inside it.
 *
 * The token itself lives in localStorage (see api/client.js). This component
 * keeps the decoded { id, role } in React state, so the UI updates when it changes.
 */
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(restoreUser)
  // A message for the login page, such as "your session has expired".
  const [notice, setNotice] = useState(null)

  const login = useCallback(async (email, password) => {
    const { access_token: token } = await requestToken(email, password)
    const nextUser = userFromToken(token)
    if (!nextUser) throw new Error('The server sent a login token this app cannot read.')
    setToken(token)
    setNotice(null)
    setUser(nextUser)
    return nextUser
  }, [])

  // The API has no logout route: a JWT stays valid until it expires, so logging
  // out means forgetting the token.
  const logout = useCallback(() => {
    setToken(null)
    setNotice(null)
    setUser(null)
  }, [])

  // The API rejected our token: log out and say why. Pages behind <RequireRole>
  // then send the user to /login by themselves.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null)
      setNotice(SESSION_EXPIRED)
      setUser(null)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  // Another tab logged in or out. All tabs share one saved token, so follow it;
  // otherwise this tab would show one account while sending another's token.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === TOKEN_STORAGE_KEY || event.key === null) {
        setUser(userFromToken(getToken()))
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const value = useMemo(() => ({ user, notice, login, logout }), [user, notice, login, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}
