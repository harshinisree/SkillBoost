const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * "2026-11-14T20:26:02" -> "14 Nov 2026", in the reader's own date style.
 * The API sends times without a time zone, so only the date part is used, and
 * it is formatted in UTC so that no time-zone conversion moves it to another day.
 */
export function formatDate(isoDateTime) {
  if (!isoDateTime) return ''
  return dateFormat.format(new Date(`${isoDateTime.slice(0, 10)}T00:00:00Z`))
}

/** plural(1, 'course') -> "1 course"; plural(10, 'course') -> "10 courses" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}
