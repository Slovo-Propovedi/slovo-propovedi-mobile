const SECONDS_PER_MINUTE = 60
const MINUTES_PER_HOUR = 60

const HOUR_FORMS = ['час', 'часа', 'часов'] as const
const MINUTE_FORMS = ['минута', 'минуты', 'минут'] as const

const pluralForm = (value: number, [one, few, many]: readonly [string, string, string]): string => {
  const lastTwoDigits = value % 100
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return many

  const lastDigit = value % 10
  if (lastDigit === 1) return one
  if (lastDigit >= 2 && lastDigit <= 4) return few
  return many
}

/**
 * Formats a duration in seconds as Russian hours and minutes, e.g. `2 часа 27 минут`.
 *
 * Expects a non-negative integer number of seconds: fractional values are floored and
 * negative values are clamped to zero. Zero minutes are omitted, and zero hours are
 * omitted too (`90` → `1 минута`).
 * @param totalSeconds - Duration in seconds.
 * @returns Human-readable Russian duration.
 */
export const formatDurationText = (totalSeconds: number): string => {
  const totalMinutes = Math.floor(Math.max(0, totalSeconds) / SECONDS_PER_MINUTE)
  if (totalMinutes === 0) return '0 минут'

  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR)
  const minutes = totalMinutes % MINUTES_PER_HOUR

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours} ${pluralForm(hours, HOUR_FORMS)}`)
  if (minutes > 0) parts.push(`${minutes} ${pluralForm(minutes, MINUTE_FORMS)}`)

  return parts.join(' ')
}
