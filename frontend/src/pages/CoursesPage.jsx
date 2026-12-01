import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { deleteCourse, enroll, listCourses, listMyEnrollments } from '../api/endpoints.js'
import { useAuth } from '../auth/AuthContext.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import CourseFormDialog from '../components/CourseFormDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Pagination from '../components/Pagination.jsx'
import Spinner from '../components/Spinner.jsx'
import TextField from '../components/TextField.jsx'
import { formatDate, plural } from '../format.js'
import { useFocusAfterRender } from '../hooks/useFocusAfterRender.js'

const PER_PAGE = 8
const DEFAULT_SORT = '-created_at'
const SORTS = [
  { value: '-created_at', label: 'Newest first' },
  { value: 'created_at', label: 'Oldest first' },
  { value: 'title', label: 'Title, A to Z' },
  { value: '-title', label: 'Title, Z to A' },
]

const SUBTITLES = {
  student: 'Find a course and enroll. Seats are limited.',
  staff: 'Every course on SkillBoost. You can edit and delete the ones you created.',
  admin: 'Every course on SkillBoost.',
}

/** page, q and sort from the URL. Anything invalid falls back to the default, so the API never sees it. */
function readParams(searchParams) {
  const page = Number(searchParams.get('page'))
  const sort = searchParams.get('sort')
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    q: (searchParams.get('q') ?? '').trim().slice(0, 100), // the API accepts up to 100 characters
    sort: SORTS.some((option) => option.value === sort) ? sort : DEFAULT_SORT,
  }
}

/** The query string for a page, search and sort, leaving out defaults: "?q=sql&page=2". */
function toQuery({ page = 1, q = '', sort = DEFAULT_SORT }) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (sort !== DEFAULT_SORT) params.set('sort', sort)
  if (page > 1) params.set('page', String(page))
  const text = params.toString()
  return text ? `?${text}` : ''
}

/**
 * The course catalog: search, sort and pages for everyone; Enroll for students;
 * New course, plus Edit and Delete on the courses they created, for staff.
 * Search, sort and page live in the URL, so the back button and links keep them.
 */
export default function CoursesPage() {
  const { user } = useAuth()
  const isStudent = user.role === 'student'
  const isStaff = user.role === 'staff'
  const [searchParams, setSearchParams] = useSearchParams()
  const { page, q, sort } = readParams(searchParams)
  const focusAfterRender = useFocusAfterRender()

  // ---------- The page of courses the URL asks for ----------
  // "Try again" bumps attempt, which changes the key and runs the request again.
  const [attempt, setAttempt] = useState(0)
  const requestKey = `${page}|${q}|${sort}|${attempt}`
  const [result, setResult] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    let ignore = false // set by the cleanup, so an answer for an old page or search is dropped
    listCourses({ page, perPage: PER_PAGE, q, sort })
      .then((data) => {
        if (!ignore) setResult({ key: requestKey, data, error: null })
      })
      .catch((err) => {
        if (!ignore) setResult({ key: requestKey, data: null, error: err.message })
      })
    return () => {
      ignore = true
    }
  }, [page, q, sort, requestKey])

  // ---------- Students: the courses they are already in, shown as "Enrolled" ----------
  const [enrolledIds, setEnrolledIds] = useState(null) // a Set of course ids, once loaded
  const [enrolledError, setEnrolledError] = useState(null)

  useEffect(() => {
    if (!isStudent) return
    let ignore = false
    listMyEnrollments()
      .then((data) => {
        if (!ignore) setEnrolledIds(new Set(data.items.map((item) => item.course_id)))
      })
      .catch((err) => {
        if (ignore) return
        setEnrolledIds(new Set())
        setEnrolledError(`Could not check which courses you are in: ${err.message}`)
      })
    return () => {
      ignore = true
    }
  }, [isStudent])

  // ---------- Enrolling ----------
  const [enrollingId, setEnrollingId] = useState(null)
  const [rowMessages, setRowMessages] = useState({}) // course id -> { kind, text }
  const [announcement, setAnnouncement] = useState('') // read out by screen readers

  function setRowMessage(courseId, message) {
    setRowMessages((messages) => ({ ...messages, [courseId]: message }))
  }

  async function handleEnroll(course) {
    setEnrollingId(course.id)
    setRowMessage(course.id, null)
    try {
      await enroll(course.id)
      setEnrolledIds((ids) => new Set(ids).add(course.id))
      setAnnouncement(`Enrolled in ${course.title}.`)
      focusAfterRender(`course-${course.id}`) // the Enroll button is gone; focus the course title
    } catch (err) {
      if (err.code === 'ALREADY_ENROLLED') {
        setEnrolledIds((ids) => new Set(ids).add(course.id))
        setRowMessage(course.id, { kind: 'info', text: err.message })
        focusAfterRender(`course-${course.id}`)
      } else {
        // For example COURSE_FULL: "This course has no seats left."
        setRowMessage(course.id, { kind: 'error', text: err.message })
        focusAfterRender(`enroll-${course.id}`)
      }
    } finally {
      setEnrollingId(null)
    }
  }

  // ---------- Staff: create and edit in one form dialog ----------
  const [dialog, setDialog] = useState(null) // { course (null for a new one), returnFocusTo }

  function openForm(course, event) {
    // When the dialog closes, focus goes back to the button that opened it.
    setDialog({ course, returnFocusTo: event.currentTarget.id })
  }

  function closeForm() {
    setDialog(null)
    focusAfterRender(dialog.returnFocusTo)
  }

  function handleCreated(course) {
    setDialog(null)
    // Back to the default view, newest first, where the new course is at the top.
    // If that view is already showing, the URL won't change, so bump attempt to load it again.
    if (searchParams.toString()) setSearchParams('')
    else setAttempt((n) => n + 1)
    setAnnouncement(`Created ${course.title}. It is first in the list.`)
    focusAfterRender('new-course')
  }

  function handleSaved(course) {
    setDialog(null)
    setResult((current) => ({
      ...current,
      data: { ...current.data, items: current.data.items.map((item) => (item.id === course.id ? course : item)) },
    }))
    setRowMessage(course.id, null)
    setAnnouncement(`Saved ${course.title}.`)
    focusAfterRender(dialog.returnFocusTo)
  }

  // ---------- Staff: delete, after asking ----------
  const [confirmingId, setConfirmingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [notice, setNotice] = useState(null)

  function askToDelete(course) {
    setConfirmingId(course.id)
    setRowMessage(course.id, null)
    focusAfterRender(`cancel-delete-${course.id}`) // the safe choice gets focus
  }

  function cancelDelete(course) {
    setConfirmingId(null)
    focusAfterRender(`delete-${course.id}`)
  }

  /** The course is gone: load this page again (the next course moves up), or the page before if it was the last one here. */
  function reloadWithout(course) {
    setConfirmingId(null)
    if (result.data.items.length === 1 && page > 1) setSearchParams(toQuery({ page: page - 1, q, sort }))
    else setAttempt((n) => n + 1)
    setRowMessage(course.id, null)
    focusAfterRender('page-title') // the row and its buttons are gone
  }

  async function handleDelete(course) {
    setDeletingId(course.id)
    try {
      await deleteCourse(course.id)
      reloadWithout(course)
      setAnnouncement(`Deleted ${course.title}.`)
    } catch (err) {
      if (err.code === 'NOT_FOUND') {
        // Already deleted (in another tab, say): this list was out of date.
        reloadWithout(course)
        setNotice(`${course.title}: ${err.message}`)
      } else if (err.code === 'COURSE_HAS_ENROLLMENTS') {
        // Asking again can't help while students are enrolled, so close the question and say why.
        setConfirmingId(null)
        setRowMessage(course.id, { kind: 'error', text: err.message })
        focusAfterRender(`delete-${course.id}`)
      } else {
        setRowMessage(course.id, { kind: 'error', text: err.message })
        focusAfterRender(`confirm-delete-${course.id}`)
      }
    } finally {
      setDeletingId(null)
    }
  }

  /** What this user can do with a course: enroll (students), or edit and delete (the staff member who created it). */
  function actionsFor(course) {
    if (isStudent) {
      if (enrolledIds.has(course.id)) return <EnrolledBadge />
      return (
        <EnrollButton
          course={course}
          enrolling={enrollingId === course.id}
          disabled={enrollingId !== null}
          onEnroll={handleEnroll}
        />
      )
    }
    // The token's user id against the course's owner. The API checks this again on every change.
    if (isStaff && course.staff_id === user.id && confirmingId !== course.id) {
      return <OwnerActions course={course} disabled={deletingId !== null} onEdit={openForm} onDelete={askToDelete} />
    }
    return null
  }

  // ---------- Search and sort: both only change the URL ----------
  function handleSearch(event) {
    event.preventDefault()
    const text = new FormData(event.currentTarget).get('q')?.toString().trim() ?? ''
    setSearchParams(toQuery({ q: text, sort }))
  }

  function handleSort(event) {
    setSearchParams(toQuery({ q, sort: event.target.value }))
  }

  const clearSearch = { search: toQuery({ sort }) }
  const loading = result.key !== requestKey || (isStudent && enrolledIds === null)
  // No courses at all: the empty message offers staff its own New course button instead of the header's.
  const noCourses = !loading && !result.error && result.data.total === 0 && !q

  let summary = ''
  let content
  if (loading) {
    content = <Spinner label="Loading courses…" />
  } else if (result.error) {
    content = (
      <div className="space-y-4">
        <Alert>{result.error}</Alert>
        <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </Button>
      </div>
    )
  } else if (result.data.total === 0) {
    content = (
      <Panel>
        {q ? (
          <EmptyState
            title={`No courses match “${q}”`}
            action={
              <Button variant="secondary" to={clearSearch}>
                Clear search
              </Button>
            }
          >
            Check the spelling, or try a shorter word.
          </EmptyState>
        ) : isStaff ? (
          <EmptyState
            title="No courses yet"
            action={
              <Button id="new-course-empty" onClick={(event) => openForm(null, event)}>
                New course
              </Button>
            }
          >
            Create the first one.
          </EmptyState>
        ) : (
          <EmptyState title="No courses yet">New courses will appear here.</EmptyState>
        )}
      </Panel>
    )
  } else if (result.data.items.length === 0) {
    // A page number past the end, e.g. from an old link.
    content = (
      <Panel>
        <EmptyState
          title="Nothing on this page"
          action={
            <Button variant="secondary" to={{ search: toQuery({ q, sort }) }}>
              Go to the first page
            </Button>
          }
        >
          There are fewer pages of results now.
        </EmptyState>
      </Panel>
    )
  } else {
    const { items, total, per_page: perPage } = result.data
    const first = (page - 1) * perPage + 1
    const last = first + items.length - 1
    summary =
      (total > items.length ? `Showing ${first}–${last} of ${total} courses` : plural(total, 'course')) +
      (q ? ` matching “${q}”` : '')

    content = (
      <>
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
          {items.map((course, index) => (
            <CourseRow
              key={course.id}
              course={course}
              index={index}
              message={rowMessages[course.id]}
              actions={actionsFor(course)}
            >
              {confirmingId === course.id && (
                <ConfirmDelete
                  course={course}
                  deleting={deletingId === course.id}
                  onConfirm={handleDelete}
                  onCancel={cancelDelete}
                />
              )}
            </CourseRow>
          ))}
        </ul>
        <Pagination
          page={page}
          totalPages={Math.ceil(total / perPage)}
          hrefFor={(target) => ({ search: toQuery({ page: target, q, sort }) })}
        />
      </>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        {/* tabIndex -1: focus moves here after a course is deleted. */}
        <h1 id="page-title" tabIndex={-1} className="type-title">
          Courses
        </h1>
        {isStaff && !noCourses && (
          <Button id="new-course" onClick={(event) => openForm(null, event)}>
            New course
          </Button>
        )}
      </div>
      <p className="type-body mt-2">{SUBTITLES[user.role]}</p>

      {/* Phones: search, then the Search button, then sort, one under another. */}
      <form role="search" onSubmit={handleSearch} className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          {/* key={q}: when the URL's search changes (back button, Clear search), the field starts over with it. */}
          <TextField
            key={q}
            id="search"
            name="q"
            type="search"
            label="Search by title"
            defaultValue={q}
            maxLength={100}
          />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
        <div className="sm:w-48">
          <TextField id="sort" label="Sort by" options={SORTS} value={sort} onChange={handleSort} />
        </div>
      </form>

      {enrolledError && (
        <div className="mt-6">
          <Alert>{enrolledError}</Alert>
        </div>
      )}
      {notice && (
        <div className="mt-6">
          <Alert kind="info">{notice}</Alert>
        </div>
      )}

      <div className="mt-6 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="type-caption">
          {summary}
        </p>
        {q && !loading && (
          <Link to={clearSearch} className="link">
            Clear search
          </Link>
        )}
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="mt-2">{content}</div>

      {dialog && (
        <CourseFormDialog
          course={dialog.course}
          onCancel={closeForm}
          onSaved={dialog.course ? handleSaved : handleCreated}
        />
      )}
    </div>
  )
}

/** The white panel that holds the list, or the message when there is nothing to list. */
function Panel({ children }) {
  return <div className="rounded-lg border border-slate-200 bg-white shadow-sm">{children}</div>
}

/**
 * One course: title, description and capacity, then what this user can do
 * with it in the actions slot. children go under the details (the "are you
 * sure" panel), followed by any message for this row.
 * Rows fade in one after another (the reveal style in index.css).
 */
function CourseRow({ course, index, message, actions, children }) {
  return (
    <li
      className="reveal flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:gap-6 sm:px-6"
      style={{ '--reveal-index': index }}
    >
      <div className="min-w-0 flex-1">
        {/* tabIndex -1: not in the Tab order, but focus can be moved here after enrolling. */}
        <h2 id={`course-${course.id}`} tabIndex={-1} className="type-section wrap-break-word">
          {course.title}
        </h2>
        <CourseDescription text={course.description} />
        <p className="type-caption mt-2">
          Up to {plural(course.capacity, 'student')} · Added {formatDate(course.created_at)}
        </p>
        {children}
        {message && (
          <div className="mt-4">
            <Alert kind={message.kind}>{message.text}</Alert>
          </div>
        )}
      </div>

      {actions && <div className="flex min-h-11 items-center sm:shrink-0">{actions}</div>}
    </li>
  )
}

function EnrollButton({ course, enrolling, disabled, onEnroll }) {
  return (
    <Button
      id={`enroll-${course.id}`}
      className="w-full sm:w-auto"
      loading={enrolling}
      disabled={disabled}
      onClick={() => onEnroll(course)}
    >
      {/* Seen: "Enroll" / "Enrolling…". Heard: "Enroll in <title>" / "Enrolling in <title>…". */}
      {enrolling ? 'Enrolling' : 'Enroll'}
      <span className="sr-only"> in {course.title}</span>
      {enrolling && '…'}
    </Button>
  )
}

/** Edit and Delete, on the courses this staff member created. Phones: side by side, full width. */
function OwnerActions({ course, disabled, onEdit, onDelete }) {
  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
      <Button id={`edit-${course.id}`} variant="secondary" disabled={disabled} onClick={(event) => onEdit(course, event)}>
        Edit<span className="sr-only"> {course.title}</span>
      </Button>
      <Button id={`delete-${course.id}`} variant="danger-outline" disabled={disabled} onClick={() => onDelete(course)}>
        Delete<span className="sr-only"> {course.title}</span>
      </Button>
    </div>
  )
}

/** The "are you sure" panel that replaces Edit and Delete while deciding. */
function ConfirmDelete({ course, deleting, onConfirm, onCancel }) {
  return (
    <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4">
      <p className="type-body">Delete this course? This can't be undone.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button
          id={`confirm-delete-${course.id}`}
          variant="danger"
          loading={deleting}
          onClick={() => onConfirm(course)}
        >
          {deleting ? 'Deleting' : 'Yes, delete'}
          <span className="sr-only"> {course.title}</span>
          {deleting && '…'}
        </Button>
        <Button id={`cancel-delete-${course.id}`} variant="ghost" disabled={deleting} onClick={() => onCancel(course)}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

/**
 * The description, cut at two lines to keep the list easy to scan. There is no
 * course page to read the rest on, so "Show more" appears whenever text was
 * actually cut. A ResizeObserver re-checks that when the width changes.
 */
function CourseDescription({ text }) {
  const [expanded, setExpanded] = useState(false)
  const [cut, setCut] = useState(false)

  const measure = useCallback((element) => {
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setCut(element.scrollHeight > element.clientHeight))
    observer.observe(element)
    return () => observer.disconnect() // React 19 runs this when the element goes away
  }, [])

  if (!text) return null
  return (
    <>
      <p ref={measure} className={`type-body mt-1 wrap-break-word ${expanded ? '' : 'line-clamp-2'}`}>
        {text}
      </p>
      {(cut || expanded) && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="link">
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  )
}

function EnrolledBadge() {
  return (
    <span className="type-caption inline-flex items-center gap-1 rounded-full bg-accent-100 px-2 font-medium text-accent-900">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
      Enrolled
    </span>
  )
}
