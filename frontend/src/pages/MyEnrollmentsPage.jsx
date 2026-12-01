import { useEffect, useState } from 'react'
import { dropCourse, listMyEnrollments } from '../api/endpoints.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Spinner from '../components/Spinner.jsx'
import { formatDate, plural } from '../format.js'
import { useFocusAfterRender } from '../hooks/useFocusAfterRender.js'

/** A student's courses, newest first, each with a Drop button. */
export default function MyEnrollmentsPage() {
  const focusAfterRender = useFocusAfterRender()

  // ---------- The enrollments ("Try again" bumps attempt to load them again) ----------
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ attempt: null, items: null, error: null })

  useEffect(() => {
    let ignore = false
    listMyEnrollments()
      .then((data) => {
        if (!ignore) setResult({ attempt, items: data.items, error: null })
      })
      .catch((err) => {
        if (!ignore) setResult({ attempt, items: null, error: err.message })
      })
    return () => {
      ignore = true
    }
  }, [attempt])

  // ---------- Dropping ----------
  // Drop asks first: once the seat is given up, someone else may take it.
  const [confirmingId, setConfirmingId] = useState(null)
  const [droppingId, setDroppingId] = useState(null)
  const [rowErrors, setRowErrors] = useState({}) // course id -> message
  const [notice, setNotice] = useState(null)
  const [announcement, setAnnouncement] = useState('') // read out by screen readers

  function setRowError(courseId, message) {
    setRowErrors((errors) => ({ ...errors, [courseId]: message }))
  }

  function removeRow(courseId) {
    setResult((current) => ({ ...current, items: current.items.filter((item) => item.course_id !== courseId) }))
    setConfirmingId(null)
    focusAfterRender('page-title') // the row and its buttons are gone
  }

  function askToDrop(item) {
    setConfirmingId(item.course_id)
    setRowError(item.course_id, null)
    focusAfterRender(`cancel-drop-${item.course_id}`) // the safe choice gets focus
  }

  function cancelDrop(item) {
    setConfirmingId(null)
    focusAfterRender(`drop-${item.course_id}`)
  }

  async function handleDrop(item) {
    setDroppingId(item.course_id)
    try {
      await dropCourse(item.course_id)
      removeRow(item.course_id)
      setAnnouncement(`Dropped ${item.title}.`)
    } catch (err) {
      if (err.code === 'NOT_FOUND') {
        // Not enrolled any more (dropped in another tab, say): this list was out of date.
        removeRow(item.course_id)
        setNotice(`${item.title}: ${err.message}`)
      } else {
        setRowError(item.course_id, err.message)
        focusAfterRender(`confirm-drop-${item.course_id}`)
      }
    } finally {
      setDroppingId(null)
    }
  }

  let content
  if (result.attempt !== attempt) {
    content = <Spinner label="Loading your courses…" />
  } else if (result.error) {
    content = (
      <div className="space-y-4">
        <Alert>{result.error}</Alert>
        <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </Button>
      </div>
    )
  } else if (result.items.length === 0) {
    content = (
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <EmptyState
          title="You're not enrolled in any courses yet"
          action={<Button to="/courses">Browse courses</Button>}
        >
          Courses you enroll in will show up here.
        </EmptyState>
      </div>
    )
  } else {
    content = (
      <>
        <p className="type-caption">{plural(result.items.length, 'course')}</p>
        <ul className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
          {result.items.map((item) => (
            <EnrollmentRow
              key={item.course_id}
              item={item}
              confirming={confirmingId === item.course_id}
              dropping={droppingId === item.course_id}
              busy={droppingId !== null}
              error={rowErrors[item.course_id]}
              onAsk={askToDrop}
              onCancel={cancelDrop}
              onDrop={handleDrop}
            />
          ))}
        </ul>
      </>
    )
  }

  return (
    <div>
      {/* tabIndex -1: focus moves here after a row is removed. */}
      <h1 id="page-title" tabIndex={-1} className="type-title">
        My enrollments
      </h1>
      <p className="type-body mt-2">Your courses, most recent first.</p>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {notice && (
        <div className="mt-6">
          <Alert kind="info">{notice}</Alert>
        </div>
      )}
      <div className="mt-6">{content}</div>
    </div>
  )
}

/** One enrollment, with Drop, or the "are you sure" panel while confirming. */
function EnrollmentRow({ item, confirming, dropping, busy, error, onAsk, onCancel, onDrop }) {
  const id = item.course_id
  return (
    <li className="p-4 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="min-w-0 flex-1">
          <h2 className="type-section wrap-break-word">{item.title}</h2>
          <p className="type-caption mt-1">Enrolled {formatDate(item.enrolled_at)}</p>
        </div>
        {!confirming && (
          <Button
            id={`drop-${id}`}
            variant="secondary"
            className="w-full sm:w-auto"
            disabled={busy}
            onClick={() => onAsk(item)}
          >
            Drop<span className="sr-only"> {item.title}</span>
          </Button>
        )}
      </div>

      {confirming && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4">
          <p className="type-body">Drop this course? Someone else may take your seat.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button id={`confirm-drop-${id}`} variant="danger" loading={dropping} onClick={() => onDrop(item)}>
              {dropping ? 'Dropping' : 'Yes, drop'}
              <span className="sr-only"> {item.title}</span>
              {dropping && '…'}
            </Button>
            <Button id={`cancel-drop-${id}`} variant="ghost" disabled={dropping} onClick={() => onCancel(item)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
    </li>
  )
}
