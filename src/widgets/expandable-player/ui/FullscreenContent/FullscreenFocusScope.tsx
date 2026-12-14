import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { Platform, StyleSheet, TVFocusGuideView } from 'react-native'
import { useHasFinePointer } from 'shared/lib/hooks/useHasFinePointer'
import { isTVPlatform } from 'shared/lib/tv'
import {
  type FullscreenFocusClaimMode,
  FullscreenTvFocusProvider,
} from './fullscreenTvFocusContext'

type ClaimState = 'armed' | 'pending' | 'spent'

const FullscreenTvFocusScope = ({
  children,
  hasOpenOverlay,
  isExpanded,
  mode,
}: {
  children: ReactNode
  hasOpenOverlay: boolean
  isExpanded: boolean
  mode: FullscreenFocusClaimMode
}) => {
  const [claimState, setClaimState] = useState<ClaimState>('pending')
  const isClaimAllowed = isExpanded && !hasOpenOverlay

  // Arm only on the expand transition: a fullscreen opened already collapsed
  // or with a layer (details, menu, queue, sound sheet) in front never claims.
  useEffect(() => {
    if (!isClaimAllowed) {
      // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- the claim is spent on collapse or when an overlay owns focus
      setClaimState('spent')
      return
    }
    // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- armed after mount so the attached play button can take focus
    setClaimState(current => (current === 'pending' ? 'armed' : current))
  }, [isClaimAllowed])

  const releaseInitialFocus = useCallback(() => {
    setClaimState(current => (current === 'armed' ? 'spent' : current))
  }, [])

  const content =
    mode === 'tv' ? (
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
    ) : (
      children
    )

  return (
    <FullscreenTvFocusProvider
      value={{
        claimsInitialFocus: claimState === 'armed',
        mode,
        releaseInitialFocus,
      }}
    >
      {content}
    </FullscreenTvFocusProvider>
  )
}

/**
 * Focus scope of the fullscreen player on TV and desktop web. On TV it wraps
 * the player and sheets in a `TVFocusGuideView` with all four traps so D-pad
 * roving stays inside instead of visiting hidden page controls. On both targets
 * it arms a one-shot initial claim after the expand mount and puts focus on the
 * play/pause button; the claim is spent on the first focus, on collapse, or
 * when an overlay is in front on open. Off TV and desktop web it returns the
 * children untouched, so touch, iOS and mobile web keep their exact tree.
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
  const isTV = isTVPlatform()
  const hasFinePointer = useHasFinePointer()
  const mode: FullscreenFocusClaimMode = isTV
    ? 'tv'
    : Platform.OS === 'web' && hasFinePointer
      ? 'web'
      : 'none'

  if (mode === 'none') return <>{children}</>

  return (
    <FullscreenTvFocusScope mode={mode} isExpanded={isExpanded} hasOpenOverlay={hasOpenOverlay}>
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
