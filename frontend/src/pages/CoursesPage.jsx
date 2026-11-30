import { useEffect, useState } from 'react'
import { listCourses } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.js'
import Alert from '../components/Alert.jsx'
import Spinner from '../components/Spinner.jsx'

/**
 * Phase 1 placeholder. It asks the API how many courses exist, which proves the
 * proxy, the Bearer token, and error handling all work. Phase 2 replaces it
 * with the real course list.
 */
export default function CoursesPage() {
  const { user } = useAuth()
  const [total, setTotal] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false // set by the cleanup below, so an answer that arrives too late is dropped
    listCourses({ perPage: 1 })
      .then((data) => {
        if (!ignore) setTotal(data.total)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
    return () => {
      ignore = true
    }
  }, [])

  let content
  if (error) content = <Alert>{error}</Alert>
  else if (total === null) content = <Spinner label="Asking the API…" />
  else content = <p>The API has {total} courses. The full list arrives in Phase 2.</p>

  return (
    <div>
      <h1 className="text-2xl font-semibold">Courses</h1>
      <p className="mt-1 text-sm text-slate-600">
        Logged in as user #{user.id} ({user.role}), read from your token.
      </p>
      <div className="mt-6">{content}</div>
    </div>
  )
}
