import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { apiError, mockApi } from '../test/api.js'
import { loginAs } from '../test/auth.js'
import { renderApp } from '../test/renderApp.jsx'

/** A course as the API sends it. */
function course(id, title, fields = {}) {
  return { id, title, description: '', capacity: 30, staff_id: 1, created_at: '2026-11-14T10:00:00', ...fields }
}

/** GET /courses: one page holding these courses. */
function pageOf(...courses) {
  return { items: courses, page: 1, per_page: 8, total: courses.length }
}

/** The list row (<li>) of a course, found by its title. */
function rowFor(title) {
  return screen.getByRole('heading', { name: title }).closest('li')
}

describe('CoursesPage, as a student', () => {
  it("a full course: the API's message appears in that row, and Enroll keeps focus for another try", async () => {
    loginAs({ id: 3, role: 'student' })
    const api = mockApi({
      'GET /courses': { body: pageOf(course(9, 'System Design Basics', { capacity: 2 }), course(7, 'Docker for Developers')) },
      'GET /enrollments/me': { body: { items: [] } },
      'POST /enrollments': { status: 409, body: apiError('COURSE_FULL', 'This course has no seats left.') },
    })
    const user = userEvent.setup()
    renderApp('/courses')

    await user.click(await screen.findByRole('button', { name: 'Enroll in System Design Basics' }))

    const row = rowFor('System Design Basics')
    expect(await within(row).findByRole('alert')).toHaveTextContent('This course has no seats left.')
    const enroll = within(row).getByRole('button', { name: 'Enroll in System Design Basics' })
    await waitFor(() => expect(enroll).toHaveFocus())
    expect(enroll).toBeEnabled()
    expect(within(row).queryByText('Enrolled')).not.toBeInTheDocument()
    expect(within(rowFor('Docker for Developers')).queryByRole('alert')).not.toBeInTheDocument()
    expect(api.calls.at(-1)).toMatchObject({ method: 'POST', path: '/enrollments', body: { course_id: 9 } })
  })
})

describe('CoursesPage, staff tools', () => {
  it('shows Edit and Delete only on the courses this staff member created', async () => {
    // The token carries the id as the string "7"; the API sends staff_id as the number 7.
    loginAs({ id: 7, role: 'staff' })
    mockApi({
      'GET /courses': {
        body: pageOf(course(1, 'Flask in Practice', { staff_id: 7 }), course(2, 'Git and GitHub Essentials', { staff_id: 8 })),
      },
    })
    renderApp('/courses')

    const mine = (await screen.findByRole('heading', { name: 'Flask in Practice' })).closest('li')
    expect(within(mine).getAllByRole('button')).toHaveLength(2)
    expect(within(mine).getByRole('button', { name: 'Edit Flask in Practice' })).toBeEnabled()
    expect(within(mine).getByRole('button', { name: 'Delete Flask in Practice' })).toBeEnabled()

    expect(within(rowFor('Git and GitHub Essentials')).queryAllByRole('button')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'New course' })).toBeInTheDocument()
  })

  it('an admin gets no staff tools, even on a course whose staff_id matches their own id', async () => {
    loginAs({ id: 1, role: 'admin' })
    mockApi({ 'GET /courses': { body: pageOf(course(5, 'Flask in Practice', { staff_id: 1 })) } })
    renderApp('/courses')

    await screen.findByRole('heading', { name: 'Flask in Practice' })
    expect(screen.queryByRole('button', { name: /^(Edit|Delete|New course)/ })).not.toBeInTheDocument()
  })
})
