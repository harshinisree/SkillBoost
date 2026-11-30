/**
 * A centered "nothing here" message: an empty list, a missing page, no access.
 *
 *   <EmptyState
 *     title="You're not enrolled in any courses yet"
 *     action={<Button to="/courses">Browse courses</Button>}
 *   >
 *     Courses you enroll in will show up here.
 *   </EmptyState>
 *
 * page: the message is the whole page, so its title is the page's <h1> and it
 * starts where every page title starts. Otherwise it sits inside a page (for
 * example an empty list) with an <h2> and room above and below.
 */
export default function EmptyState({ title, children, action, page = false }) {
  const Heading = page ? 'h1' : 'h2'
  return (
    <div className={`mx-auto max-w-sm text-center ${page ? '' : 'py-12'}`}>
      <Heading className={page ? 'type-title' : 'type-section'}>{title}</Heading>
      {children && <p className="type-body mt-2">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
