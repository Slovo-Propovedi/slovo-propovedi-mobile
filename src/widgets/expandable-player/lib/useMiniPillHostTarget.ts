import { useCallback, useRef, useState } from 'react'
import { findNodeHandle, type FocusEvent, type ViewInstance } from 'react-native'
import { isOwnFocusEvent } from 'shared/lib/focus-visibility'
import { useFocusTarget, useFocusTargetRegistration } from 'shared/lib/list-navigation'

/**
 * Host focus state and registration of the collapsed mini pill: the pill host
 * is the chain's `miniPill` target, accepts only its own native focus events,
 * remembers whether native focus already returned to it on exit, and stamps
 * the landing moment for the entry-key guard.
 * @param params - Gate state shared with the roving controls.
 * @param params.gateActive - Whether the D-pad gate is active on this platform.
 * @param params.hasBeenEntered - Whether the pill has ever been entered.
 * @param params.isEntered - Whether the pill children are currently entered.
 * @param params.setContainerFocused - Updates the model's host-focus flag.
 * @returns Host refs, registration callback and the host focus target props.
 */
export const useMiniPillHostTarget = ({
  gateActive,
  hasBeenEntered,
  isEntered,
  setContainerFocused,
}: {
  gateActive: boolean
  hasBeenEntered: boolean
  isEntered: boolean
  setContainerFocused: (value: boolean) => void
}) => {
  const pageListTarget = useFocusTarget('pageList')
  const pageActionTarget = useFocusTarget('pageAction')
  const hostNodeRef = useRef<null | ViewInstance>(null)
  const hostFocusedRef = useRef(false)
  const focusedAtRef = useRef(0)
  const [hostTag, setHostTag] = useState<number | undefined>(undefined)
  const registerHostTarget = useFocusTargetRegistration('miniPill', node => {
    hostNodeRef.current = node
    const tag = node === null ? null : findNodeHandle(node)
    const nextTag = typeof tag === 'number' ? tag : undefined
    setHostTag(current => (current === nextTag ? current : nextTag))
  })

  const handleHostFocus = useCallback(
    (event?: FocusEvent) => {
      if (!isOwnFocusEvent(event, hostTag ?? null)) return
      hostFocusedRef.current = true
      focusedAtRef.current = Date.now()
      setContainerFocused(true)
    },
    [hostTag, setContainerFocused],
  )

  const handleHostBlur = useCallback(
    (event?: FocusEvent) => {
      if (!isOwnFocusEvent(event, hostTag ?? null)) return
      hostFocusedRef.current = false
      setContainerFocused(false)
    },
    [hostTag, setContainerFocused],
  )

  const hostTarget = gateActive
    ? {
        focusable: true,
        hasTVPreferredFocus: hasBeenEntered && !isEntered,
        nextFocusUp: pageListTarget ?? pageActionTarget,
        onBlur: handleHostBlur,
        onFocus: handleHostFocus,
      }
    : undefined

  return {
    focusedAtRef,
    hostFocusedRef,
    hostNodeRef,
    hostTag,
    hostTarget,
    registerHostTarget,
  }
}
