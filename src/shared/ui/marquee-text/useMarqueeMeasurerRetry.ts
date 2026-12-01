import { type RefObject, useEffect } from 'react'

// If a device never reports the hidden measurer's `onTextLayout`, `textWidth`
// stays 0 and the title never marquees. Remount the measurer with a growing
// delay and a barely-visible opacity until a layout pass lands.
const MEASURER_RETRY_MAX_ATTEMPTS = 5
const MEASURER_RETRY_BASE_MS = 400

interface MarqueeMeasurerRetryParams {
  /** Attempts already spent for the current text. */
  attempt: number
  isWeb: boolean
  /** Latched once any width lands for the current text. */
  measuredRef: RefObject<boolean>
  /** Remounts the measurer for the next attempt. */
  onRetry: () => void
  text: string
}

/**
 * Native-only self-heal: remount the measurer until a width lands. A landed
 * width stops the loop; the pending timer is cleared on re-run/unmount.
 * @param params - Retry state and the remount callback.
 * @param params.attempt - Attempts already spent for the current text.
 * @param params.isWeb - Web measures synchronously, so it never retries.
 * @param params.measuredRef - Latched measurement flag.
 * @param params.onRetry - Remounts the measurer for the next attempt.
 * @param params.text - Current line; a change starts a fresh attempt episode.
 */
export const useMarqueeMeasurerRetry = ({
  attempt,
  isWeb,
  measuredRef,
  onRetry,
  text,
}: MarqueeMeasurerRetryParams) => {
  useEffect(() => {
    if (isWeb || !text) return
    if (measuredRef.current) return

    if (attempt >= MEASURER_RETRY_MAX_ATTEMPTS) {
      console.warn(
        `MarqueeText: text width measurement failed after ${MEASURER_RETRY_MAX_ATTEMPTS} attempts`,
      )
      return
    }

    const timer = setTimeout(onRetry, MEASURER_RETRY_BASE_MS * (attempt + 1))

    return () => clearTimeout(timer)
  }, [attempt, isWeb, measuredRef, onRetry, text])
}
