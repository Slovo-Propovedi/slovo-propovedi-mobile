import { type RefObject, useEffect } from 'react'
import { type ViewInstance } from 'react-native'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'

// The post-commit restore/focus request must land after the native view props
// updated (focusable flipped on the wrapper, rows demoted), otherwise the
// still-focused row keeps control and the arrows stay dead.
const FOCUS_REQUEST_DELAY_MS = 16

/**
 * Effects that move native focus onto the container or hand a restored focus
 * to an owner-provided target after the native commit.
 * @param params - Focus request flags, container node and optional restore override.
 * @param params.focusRestoreRequest - Pending restore request after exit.
 * @param params.nodeRef - Native ref of the container wrapper.
 * @param params.onRestoreFocus - Override target for the exit restore (e.g. Toggle button).
 * @param params.requestFocus - One-shot request to move focus onto the container.
 */
export const useListFocusContainerFocusEffects = ({
  focusRestoreRequest,
  nodeRef,
  onRestoreFocus,
  requestFocus,
}: {
  focusRestoreRequest: boolean
  nodeRef: RefObject<null | ViewInstance>
  onRestoreFocus?: () => void
  requestFocus: boolean
}) => {
  useEffect(() => {
    if (!focusRestoreRequest) return

    const timer = setTimeout(() => {
      if (onRestoreFocus !== undefined) onRestoreFocus()
      else requestNativeFocus(nodeRef.current)
    }, FOCUS_REQUEST_DELAY_MS)

    return () => clearTimeout(timer)
  }, [focusRestoreRequest, nodeRef, onRestoreFocus])

  useEffect(() => {
    if (!requestFocus) return

    const timer = setTimeout(() => requestNativeFocus(nodeRef.current), FOCUS_REQUEST_DELAY_MS)

    return () => clearTimeout(timer)
  }, [nodeRef, requestFocus])
}
