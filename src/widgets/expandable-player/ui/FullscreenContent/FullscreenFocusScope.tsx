import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { StyleSheet, TVFocusGuideView } from 'react-native'
import { isTVPlatform } from 'shared/lib/tv'
import { FullscreenTvFocusProvider } from './fullscreenTvFocusContext'

type ClaimState = 'armed' | 'pending' | 'spent'

const FullscreenTvFocusScope = ({
  children,
  hasOpenOverlay,
  isExpanded,
}: {
  children: ReactNode
  hasOpenOverlay: boolean
  isExpanded: boolean
}) => {
  const [claimState, setClaimState] = useState<ClaimState>('pending')

  // FullscreenContent is pre-mounted for the session, so the scope must arm on
  // every expand transition, not only on mount. Collapsed resets to pending;
  // an overlay in front spends the claim for that expand.
  useEffect(() => {
    if (!isExpanded) {
      // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- reset so the next expand arms the pre-mounted scope
      setClaimState('pending')
      return
    }
    if (hasOpenOverlay) {
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- an overlay owns focus for this expand
      setClaimState('spent')
      return
    }
    // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- armed after mount/expand so the attached play button can take focus
    setClaimState(current => (current === 'pending' ? 'armed' : current))
  }, [hasOpenOverlay, isExpanded])

  const releaseInitialFocus = useCallback(() => {
    setClaimState(current => (current === 'armed' ? 'spent' : current))
  }, [])

  return (
    <FullscreenTvFocusProvider
      value={{
        claimsInitialFocus: claimState === 'armed',
        mode: 'tv',
        releaseInitialFocus,
      }}
    >
      <TVFocusGuideView
        trapFocusUp
        trapFocusDown
        trapFocusLeft
        trapFocusRight
        style={styles.trap}
        pointerEvents='box-none'
        onFocusEnter={releaseInitialFocus}
      >
        {children}
      </TVFocusGuideView>
    </FullscreenTvFocusProvider>
  )
}

/**
 * Focus scope of the fullscreen player on TV: a `TVFocusGuideView` with all
 * four traps keeps D-pad roving inside the player instead of visiting hidden
 * page controls, and arms a one-shot initial focus claim on play/pause on each
 * expand transition (the content is pre-mounted while collapsed). The claim is
 * spent on the first focus, reset on collapse, or held spent when an overlay is
 * in front on open. Off TV the children are returned untouched:
 * desktop web keeps keyboard navigation but never claims autofocus on mount
 * (a fine pointer is present), and touch platforms never autofocus either.
 * @param props - Scope props.
 * @param props.children - Fullscreen player content and its sheets.
 * @param props.hasOpenOverlay - Whether a details/menu/queue/sound layer is open.
 * @param props.isExpanded - Whether the player is expanded (not collapsing).
 */
export const FullscreenFocusScope = ({
  children,
  hasOpenOverlay,
  isExpanded,
}: {
  children: ReactNode
  hasOpenOverlay: boolean
  isExpanded: boolean
}) => {
  if (!isTVPlatform()) return <>{children}</>

  return (
    <FullscreenTvFocusScope isExpanded={isExpanded} hasOpenOverlay={hasOpenOverlay}>
      {children}
    </FullscreenTvFocusScope>
  )
}

const styles = StyleSheet.create({
  trap: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
})
