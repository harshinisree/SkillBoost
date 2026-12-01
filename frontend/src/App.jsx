import { Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext.js'
import RequireRole from './auth/RequireRole.jsx'
import Layout from './components/Layout.jsx'
import CoursesPage from './pages/CoursesPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyEnrollmentsPage from './pages/MyEnrollmentsPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import PendingUsersPage from './pages/PendingUsersPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

/** Every URL the app knows, and who may open it. */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomeRedirect />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        <Route element={<RequireRole />}>
          <Route path="courses" element={<CoursesPage />} />
        </Route>
        <Route element={<RequireRole roles={['student']} />}>
          <Route path="my-enrollments" element={<MyEnrollmentsPage />} />
        </Route>
        <Route element={<RequireRole roles={['admin']} />}>
          <Route path="admin/pending" element={<PendingUsersPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

/** "/" sends each user to their main page: admins to approvals, everyone else to courses. */
function HomeRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'admin' ? '/admin/pending' : '/courses'} replace />
}
