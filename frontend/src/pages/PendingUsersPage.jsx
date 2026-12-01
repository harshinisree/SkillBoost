import { useEffect, useState } from 'react'
import { approveUser, listPendingUsers } from '../api/endpoints.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Spinner from '../components/Spinner.jsx'
import { formatDate, plural } from '../format.js'
import { useFocusAfterRender } from '../hooks/useFocusAfterRender.js'

const ROLE_LABELS = { student: 'Student', staff: 'Staff' }

/** Accounts waiting for an admin, oldest first, each with Approve. */
export default function PendingUsersPage() {
  const focusAfterRender = useFocusAfterRender()

  // ---------- The pending accounts ("Try again" bumps attempt to load them again) ----------
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ attempt: null, items: null, error: null })

  useEffect(() => {
    let ignore = false
    listPendingUsers()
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

  // ---------- Approving ----------
  const [approvingId, setApprovingId] = useState(null)
  const [rowErrors, setRowErrors] = useState({}) // user id -> message
  const [announcement, setAnnouncement] = useState('') // read out by screen readers

  function setRowError(userId, message) {
    setRowErrors((errors) => ({ ...errors, [userId]: message }))
  }

  async function handleApprove(account) {
    setApprovingId(account.id)
    setRowError(account.id, null)
    try {
      await approveUser(account.id)
      // The account leaves the list. Focus moves to the next person's name (or
      // the one before), so an admin can work down the list with Tab and Enter;
      // once the list is empty, to the page title.
      const index = result.items.findIndex((item) => item.id === account.id)
      const neighbour = result.items[index + 1] ?? result.items[index - 1]
      setResult((current) => ({ ...current, items: current.items.filter((item) => item.id !== account.id) }))
      setAnnouncement(`Approved ${account.name}. They can log in now.`)
      focusAfterRender(neighbour ? `user-${neighbour.id}` : 'page-title')
    } catch (err) {
      setRowError(account.id, err.message)
      focusAfterRender(`approve-${account.id}`)
    } finally {
      setApprovingId(null)
    }
  }

  let content
  if (result.attempt !== attempt) {
    content = <Spinner label="Loading pending accounts…" />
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
        <EmptyState title="No accounts are waiting for approval">New sign-ups will show up here.</EmptyState>
      </div>
    )
  } else {
    content = (
      <>
        <p className="type-caption">{plural(result.items.length, 'account')} waiting</p>
        <ul className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
          {result.items.map((account) => (
            <PendingRow
              key={account.id}
              account={account}
              approving={approvingId === account.id}
              disabled={approvingId !== null}
              error={rowErrors[account.id]}
              onApprove={handleApprove}
            />
          ))}
        </ul>
      </>
    )
  }

  return (
    <div>
      {/* tabIndex -1: focus moves here once the last account is approved. */}
      <h1 id="page-title" tabIndex={-1} className="type-title">
        Pending users
      </h1>
      <p className="type-body mt-2">New accounts can't log in until you approve them. Oldest first.</p>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="mt-6">{content}</div>
    </div>
  )
}

/** One account: name, email, the role it asked for, and Approve. */
function PendingRow({ account, approving, disabled, error, onApprove }) {
  return (
    <li className="p-4 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="min-w-0 flex-1">
          {/* tabIndex -1: focus lands here when the account above it is approved. */}
          <h2 id={`user-${account.id}`} tabIndex={-1} className="type-section wrap-break-word">
            {account.name}
          </h2>
          <p className="type-body wrap-break-word">{account.email}</p>
          <p className="type-caption mt-1 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2 font-medium">
              {ROLE_LABELS[account.role] ?? account.role}
            </span>
            Registered {formatDate(account.created_at)}
          </p>
        </div>
        <Button
          id={`approve-${account.id}`}
          className="w-full sm:w-auto"
          loading={approving}
          disabled={disabled}
          onClick={() => onApprove(account)}
        >
          {/* Heard: "Approve <name>" / "Approving <name>…". */}
          {approving ? 'Approving' : 'Approve'}
          <span className="sr-only"> {account.name}</span>
          {approving && '…'}
        </Button>
      </div>
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
    </li>
  )
}
