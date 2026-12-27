import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { StyleSheet, TVFocusGuideView } from 'react-native'
import { isTVPlatform } from 'shared/lib/tv'
import { FullscreenTvFocusProvider, useFullscreenTvInitialFocus } from './fullscreenTvFocusContext'

type ClaimState = 'armed' | 'pending' | 'spent'

const useTvFocusClaim = (isExpanded: boolean, hasOpenOverlay: boolean) => {
  const [claimState, setClaimState] = useState<ClaimState>('pending')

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

  return { claimsInitialFocus: claimState === 'armed', releaseInitialFocus }
}

const TvFocusClaimProvider = ({
  children,
  hasOpenOverlay,
  isExpanded,
}: {
  children: ReactNode
  hasOpenOverlay: boolean
  isExpanded: boolean
}) => {
  const { claimsInitialFocus, releaseInitialFocus } = useTvFocusClaim(isExpanded, hasOpenOverlay)

  return (
    <FullscreenTvFocusProvider value={{ claimsInitialFocus, mode: 'tv', releaseInitialFocus }}>
      {children}
    </FullscreenTvFocusProvider>
  )
}

/**
 * TV focus-claim provider of the fullscreen player: arms the one-shot
 * play/pause claim on each expand transition so the persistent play can take
 * first focus, resets on collapse and spends the claim while an overlay is in
 * front. Off TV it leaves the default no-claim context in place.
 * @param props - Provider props.
 * @param props.children - Player layers inside the container.
 * @param props.hasOpenOverlay - Whether a details/menu/queue/sound layer is open.
 * @param props.isExpanded - Whether the player is expanded (not collapsing).
 */
export const FullscreenTvFocusProviderRoot = ({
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
    <TvFocusClaimProvider isExpanded={isExpanded} hasOpenOverlay={hasOpenOverlay}>
      {children}
    </TvFocusClaimProvider>
  )
}

/**
 * Focus trap of the fullscreen player on TV: a `TVFocusGuideView` with all four
 * traps keeps D-pad roving inside the fullscreen player. The persistent
 * transport stays outside the trap (it is the mini pill's own control while
 * collapsed) and routes into the trap through the explicit focus chain.
 * @param props - Trap props.
 * @param props.children - Fullscreen player content and its sheets.
 */
export const FullscreenFocusTrap = ({ children }: { children: ReactNode }) => {
  const { releaseInitialFocus } = useFullscreenTvInitialFocus()
  if (!isTVPlatform()) return <>{children}</>

  return (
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
