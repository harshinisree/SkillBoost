import Button from './Button.jsx'

/**
 * "Previous" and "Next" with "Page 2 of 5" between them. Renders nothing when
 * everything fits on one page.
 *
 * The buttons are links built by hrefFor(page), so the page number lives in the
 * URL: the back button, reloading, and sharing a link all keep the page.
 */
export default function Pagination({ page, totalPages, hrefFor }) {
  if (totalPages <= 1) return null

  // A new page of results should start at the top, not where the old one ended.
  const scrollToTop = () => window.scrollTo(0, 0)

  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Button variant="secondary" to={hrefFor(page - 1)} onClick={scrollToTop}>
          Previous
        </Button>
      ) : (
        <Button variant="secondary" disabled>
          Previous
        </Button>
      )}

      <p className="type-caption">
        Page {page} of {totalPages}
      </p>

      {page < totalPages ? (
        <Button variant="secondary" to={hrefFor(page + 1)} onClick={scrollToTop}>
          Next
        </Button>
      ) : (
        <Button variant="secondary" disabled>
          Next
        </Button>
      )}
    </nav>
  )
}
