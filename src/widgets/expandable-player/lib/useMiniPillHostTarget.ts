import { useCallback, useRef, useState } from 'react'
import { findNodeHandle, type FocusEvent, type ViewInstance } from 'react-native'
import { isOwnFocusEvent } from 'shared/lib/focus-visibility'
import { useFocusTarget, useFocusTargetRegistration } from 'shared/lib/list-navigation'

/**
 * Host focus state and registration of the collapsed mini pill: the pill host
 * is the chain's `miniPill` target, accepts only its own native focus events,
 * remembers whether native focus already returned to it on exit, and marks the
 * release of the key press that landed focus on the host for one-shot
 * consumption.
 * @param params - Gate state shared with the roving controls.
 * @param params.gateActive - Whether the D-pad gate is active on this platform.
 * @param params.hasBeenEntered - Whether the pill has ever been entered.
 * @param params.isCovered - Whether the fullscreen sheet covers the pill.
 * @param params.isEntered - Whether the pill children are currently entered.
 * @param params.setContainerFocused - Updates the model's host-focus flag.
 * @returns Host refs, registration callback, landing-release consumer, host target props and the page-above Up target.
 */
export const useMiniPillHostTarget = ({
  gateActive,
  hasBeenEntered,
  isCovered,
  isEntered,
  setContainerFocused,
}: {
  gateActive: boolean
  hasBeenEntered: boolean
  isCovered: boolean
  isEntered: boolean
  setContainerFocused: (value: boolean) => void
}) => {
  const pageListTarget = useFocusTarget('pageList')
  const pageActionTarget = useFocusTarget('pageAction')
  const hostNodeRef = useRef<null | ViewInstance>(null)
  const hostFocusedRef = useRef(false)
  // Native focus landing brings its own Down key-up: focus moves on key-down
  // while the fork releases directional events only on key-up. That single
  // release is consumed once so it cannot enter the children; a later Down has
  // no focus landing in front of it and enters. Focus arriving back from the
  // children on exit keeps `isEntered` true, so it never arms the marker.
  const landingReleasePendingRef = useRef(false)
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
      if (!isEntered) landingReleasePendingRef.current = true
      setContainerFocused(true)
    },
    [hostTag, isEntered, setContainerFocused],
  )

  const handleHostBlur = useCallback(
    (event?: FocusEvent) => {
      if (!isOwnFocusEvent(event, hostTag ?? null)) return
      hostFocusedRef.current = false
      landingReleasePendingRef.current = false
      setContainerFocused(false)
    },
    [hostTag, setContainerFocused],
  )

  const consumeLandingRelease = useCallback((): boolean => {
    if (!landingReleasePendingRef.current) return false
    landingReleasePendingRef.current = false

    return true
  }, [])

  const upTarget = pageListTarget ?? pageActionTarget
  const hostTarget = isCovered
    ? { focusable: false }
    : gateActive
      ? {
          focusable: true,
          hasTVPreferredFocus: hasBeenEntered && !isEntered,
          nextFocusUp: upTarget,
          onBlur: handleHostBlur,
          onFocus: handleHostFocus,
        }
      : undefined

  return {
    consumeLandingRelease,
    hostFocusedRef,
    hostNodeRef,
    hostTag,
    hostTarget,
    registerHostTarget,
    upTarget,
  }
}
