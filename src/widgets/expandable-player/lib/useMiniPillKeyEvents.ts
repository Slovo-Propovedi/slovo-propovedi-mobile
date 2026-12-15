import { type RefObject, useCallback } from 'react'
import { useTVKeyEvents } from 'shared/lib/tv'
import {
  EXIT_EVENTS,
  isMiniPillEnterEvent,
  isMiniPillSelectEvent,
  KEY_ACTION_UP,
} from './miniPillEntry'

/**
 * Remote key handling of the mini pill gate: consumes the release of the key
 * press that landed focus on the host, enters the children on the next Down or
 * immediately on OK, and exits back to the host on Up.
 * @param params - Gate state the handler reacts to.
 * @param params.consumeLandingRelease - Takes the pending landing-release marker.
 * @param params.enter - Enters the roving controls.
 * @param params.exit - Exits the roving controls back to the host.
 * @param params.gateActive - Whether the D-pad gate is active on this platform.
 * @param params.hostFocusedRef - Whether native focus sits on the pill host.
 * @param params.isEntered - Whether the roving controls are currently entered.
 * @param params.setContainerFocused - Updates the model's host-focus flag.
 */
export const useMiniPillKeyEvents = ({
  consumeLandingRelease,
  enter,
  exit,
  gateActive,
  hostFocusedRef,
  isEntered,
  setContainerFocused,
}: {
  consumeLandingRelease: () => boolean
  enter: (startIndex?: number) => void
  exit: () => void
  gateActive: boolean
  hostFocusedRef: RefObject<boolean>
  isEntered: boolean
  setContainerFocused: (value: boolean) => void
}) => {
  useTVKeyEvents(
    useCallback(
      event => {
        if (!gateActive) return
        if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
        if (!isEntered) {
          // Read the synchronous focus ref, not the model's React state: a
          // native focus change and the key-up can arrive in the same frame,
          // before the blur render commits. A stale `true` would enter the
          // pill and steal native focus back to it from the page.
          if (!hostFocusedRef.current) return
          if (!isMiniPillEnterEvent(event.eventType)) {
            // Any other key release ends the landing press; drop its marker
            // so a later Down is not swallowed.
            consumeLandingRelease()
            return
          }
          // OK never causes the landing, so it enters even while the landing
          // release is still pending; it also clears a stale marker.
          const isSelect = isMiniPillSelectEvent(event.eventType)
          if (!isSelect && consumeLandingRelease()) return
          consumeLandingRelease()
          hostFocusedRef.current = false
          enter(0)
          return
        }
        if (EXIT_EVENTS.has(event.eventType)) {
          exit()
          // The Up key already moved native focus onto the host before this
          // key-up handler ran; keep the model in sync with that landing.
          if (hostFocusedRef.current) setContainerFocused(true)
        }
      },
      [
        consumeLandingRelease,
        enter,
        exit,
        gateActive,
        hostFocusedRef,
        isEntered,
        setContainerFocused,
      ],
    ),
  )
}
