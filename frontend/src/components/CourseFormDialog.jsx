import { useState } from 'react'
import { createCourse, updateCourse } from '../api/endpoints.js'
import { useFocusAfterRender } from '../hooks/useFocusAfterRender.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import Dialog from './Dialog.jsx'
import TextField from './TextField.jsx'

// The API's limits (CourseSchema in app/schemas.py).
const MAX_TITLE = 150
const MAX_DESCRIPTION = 5000
// The API sets no upper limit, but capacity is a MySQL INT column: a larger
// number would fail in the database and come back as a 500.
const MAX_CAPACITY = 2_147_483_647

const FIELDS = ['title', 'description', 'capacity'] // in form order, to focus the first problem

/** Length in characters as Python counts them: an emoji is 1, where JavaScript's .length says 2. */
const characters = (text) => [...text].length

/** The API's own rules, checked before sending: { field: message }. */
function validate({ title, description, capacity }) {
  const errors = {}
  if (!title.trim()) errors.title = 'Enter a title.'
  else if (characters(title.trim()) > MAX_TITLE) errors.title = 'Use 150 characters or fewer.'

  if (characters(description.trim()) > MAX_DESCRIPTION) errors.description = 'Use 5,000 characters or fewer.'

  const seats = capacity.trim()
  if (!seats) errors.capacity = 'Enter how many students can enroll.'
  else if (!/^\d+$/.test(seats)) errors.capacity = 'Enter a whole number, like 30.'
  else if (Number(seats) < 1) errors.capacity = 'Allow at least 1 student.'
  else if (Number(seats) > MAX_CAPACITY) errors.capacity = 'Enter a number up to 2,147,483,647.'

  return errors
}

/**
 * The course form, in a dialog. One form serves both "New course" (no course)
 * and Edit (course = the course to change). The API's PUT replaces the whole
 * course, so the form always sends every field.
 *
 * - onSaved(course): the API accepted it; course is the saved version.
 * - onCancel(): Cancel or Esc. Neither works while saving.
 */
export default function CourseFormDialog({ course, onSaved, onCancel }) {
  const editing = Boolean(course)
  const [form, setForm] = useState({
    title: course?.title ?? '',
    description: course?.description ?? '',
    capacity: course ? String(course.capacity) : '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const focusAfterRender = useFocusAfterRender()

  /** An onChange handler that copies one field's value into the form state. */
  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError(null)
    const errors = validate(form)
    setFieldErrors(errors)
    const firstProblem = FIELDS.find((field) => errors[field])
    if (firstProblem) {
      focusAfterRender(`course-form-${firstProblem}`)
      return
    }

    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      capacity: Number(form.capacity.trim()), // a JSON number: the API refuses "30" as text
    }
    setSaving(true)
    try {
      const saved = editing ? await updateCourse(course.id, body) : await createCourse(body)
      onSaved(saved) // the page closes the dialog
    } catch (err) {
      setFormError(err.message)
      setSaving(false)
      focusAfterRender('course-form-submit')
    }
  }

  let submitLabel = editing ? 'Save changes' : 'Create course'
  if (saving) submitLabel = editing ? 'Saving changes…' : 'Creating course…'

  return (
    <Dialog id="course-form" title={editing ? 'Edit course' : 'New course'} onClose={onCancel} canClose={!saving}>
      {/* noValidate: the browser's own pop-ups are replaced by the messages under each field. */}
      <form noValidate onSubmit={handleSubmit}>
        <fieldset disabled={saving} className="min-w-0 space-y-4">
          <Alert>{formError}</Alert>

          <TextField
            id="course-form-title"
            label="Title"
            hint="Up to 150 characters."
            required
            value={form.title}
            onChange={update('title')}
            error={fieldErrors.title}
          />
          <TextField
            id="course-form-description"
            label="Description"
            hint="Optional. Up to 5,000 characters."
            multiline
            rows={4}
            value={form.description}
            onChange={update('description')}
            error={fieldErrors.description}
          />
          <TextField
            id="course-form-capacity"
            label="Capacity"
            hint="How many students can enroll."
            inputMode="numeric"
            autoComplete="off"
            required
            value={form.capacity}
            onChange={update('capacity')}
            error={fieldErrors.capacity}
          />

          {/* Same order on screen as for the keyboard: the main action first, then Cancel. */}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button id="course-form-submit" type="submit" loading={saving}>
              {submitLabel}
            </Button>
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  )
}
