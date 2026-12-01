import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function NotFoundPage() {
  return (
    <EmptyState page title="Page not found" action={<Button to="/">Go to your home page</Button>}>
      There is nothing at this address.
    </EmptyState>
  )
}
