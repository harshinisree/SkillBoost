/**
 * One function per API route, so pages never build URLs or request bodies.
 * Responses are returned exactly as the API sends them (snake_case fields).
 * The API table in the main README lists who may call each route.
 */
import { apiFetch } from './client.js'

// ---------- Auth (public) ----------

/** -> the new user, with status "pending" until an admin approves it */
export function register({ name, email, password, role }) {
  return apiFetch('/auth/register', { method: 'POST', body: { name, email, password, role } })
}

/** -> { access_token, token_type, expires_in } */
export function login(email, password) {
  return apiFetch('/auth/login', { method: 'POST', body: { email, password } })
}

// ---------- Courses ----------

/**
 * Any logged-in user. -> { items, page, per_page, total }
 * sort is one of: title, -title, created_at, -created_at (the API's default).
 */
export function listCourses({ page, perPage, q, sort } = {}) {
  return apiFetch('/courses', { query: { page, per_page: perPage, q, sort } })
}

/** Staff. course = { title, description, capacity } -> the new course */
export function createCourse(course) {
  return apiFetch('/courses', { method: 'POST', body: course })
}

/** Staff, own courses only. PUT replaces the course, so send every field. -> the course */
export function updateCourse(courseId, course) {
  return apiFetch(`/courses/${courseId}`, { method: 'PUT', body: course })
}

/** Staff, own courses only. 409 COURSE_HAS_ENROLLMENTS while students are enrolled. */
export function deleteCourse(courseId) {
  return apiFetch(`/courses/${courseId}`, { method: 'DELETE' })
}

// ---------- Enrollments (students) ----------

/** -> the enrollment. 409 COURSE_FULL or ALREADY_ENROLLED, 404 unknown course. */
export function enroll(courseId) {
  return apiFetch('/enrollments', { method: 'POST', body: { course_id: courseId } })
}

/** -> { items: [{ course_id, title, enrolled_at }] }, newest first */
export function listMyEnrollments() {
  return apiFetch('/enrollments/me')
}

/** 404 if you are not enrolled in this course. */
export function dropCourse(courseId) {
  return apiFetch(`/enrollments/${courseId}`, { method: 'DELETE' })
}

// ---------- Admin ----------

/** -> { items: [user] }, oldest first */
export function listPendingUsers() {
  return apiFetch('/admin/pending')
}

/** -> the user, now "approved" */
export function approveUser(userId) {
  return apiFetch(`/admin/approve/${userId}`, { method: 'POST' })
}
