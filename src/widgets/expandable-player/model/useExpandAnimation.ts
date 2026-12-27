import { useCallback } from 'react'
import { useSharedValue } from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { useAtomMorphDriver } from 'shared/lib/hooks/useAtomMorphDriver'
import { useBarBottomPadding, useLayoutBaseWidth } from 'shared/ui/layout'
import { useAppStateSnap } from './useAppStateSnap'
import { type UseExpandAnimationResult } from './useExpandAnimation.types'
import { useExpandFlightGeometry } from './useExpandFlightGeometry'
import { useGeometryAnimatedStyles } from './useGeometryAnimatedStyles'
import { useGestureGatedSettled } from './useGestureGatedSettled'
import { useOpacityStyles } from './useOpacityStyles'
import { usePlayerViewport } from './usePlayerViewport'
import { useProgressAnimation } from './useProgressAnimation'
import { useRestingStyles } from './useRestingStyles'

export const useExpandAnimation = (
  expanded: boolean,
  tabBarHeight: number,
): UseExpandAnimationResult => {
  const progress = useSharedValue(0)
  // UI-thread mirror of the bar collapse (axis D); the shared flight channels
  // carry the same `barProgress` shared value to every worklet. The React
  // resting-state commit is gated on the drag owning the expand flight.
  const { settled: barSettledCollapsed } = useAtomMorphDriver(oneLineBarMorphDriver)
  const settledCollapsed = useGestureGatedSettled(barSettledCollapsed)
  const geometryReapplyTick = useSharedValue(0)
  const viewport = usePlayerViewport()
  const { fontScale, height: screenHeight, width: screenWidth } = viewport
  // The compact pill is sized from the orientation-independent layout base, so
  // a phone rotation moves it without resizing it. `screenWidth` stays live: it
  // centres the pill and spans the fullscreen sheet.
  const contentWidth = useLayoutBaseWidth()
  // The fullscreen box spans the app root, which is the window (viewport) on
  // every platform. Never clamp against `Dimensions.get('screen')`: on web it
  // is the physical `window.screen.height`, which can be SHORTER than the
  // viewport (headless rigs, zoomed-out desktop windows), pulling the whole
  // fullscreen geometry above the real bottom (the sheet leaves a band and the
  // pill content splits from the glass). Native window == screen, so the
  // viewport height is the one authority everywhere.
  const fullScreenHeight = screenHeight
  // One authority for the wide pill's rest line: the same chrome bottom padding
  // the islands row uses, threaded to the pure geometry as a plain number.
  const wideBottomInset = useBarBottomPadding()
  // ONE source of truth for the expand-flight inputs, shared through
  // ExpandFlightScope with the container, persistent cover and content ride.
  const flightGeometry = useExpandFlightGeometry({
    contentWidth,
    fontScale,
    fullScreenHeight,
    geometryReapplyTick,
    insets: viewport.insets,
    screenWidth,
    tabBarHeight,
    wideBottomInset,
  })
  const { settledExpanded, settledExpandedSv, settleOnSnap } = useProgressAnimation(
    expanded,
    progress,
  )
  useAppStateSnap(expanded, progress, settleOnSnap)
  // Resting geometry follows the SETTLED expand state (like `settledCollapsed`).
  const { collapsedGlassStyle, expandedGlassStyle, miniBarRestingStyle, restingTransformStyle } =
    useRestingStyles({
      barCollapsed: settledCollapsed,
      contentWidth,
      expanded: settledExpanded,
      fullScreenHeight,
      screenWidth,
      tabBarHeight,
      wideBottomInset,
    })
  const { containerStyle, flightGlassStyle, miniBarStyle } = useGeometryAnimatedStyles({
    flightGeometry,
    geometryReapplyTick,
    progress,
  })
  const { backdropStyle, fullStyle, sheetVisibilityStyle } = useOpacityStyles(progress)

  /**
   * Forces the containerStyle worklet to re-run and re-apply current (correct)
   * transform on the UI thread — the heal channel for the cached-props stomp
   * (Issue #63). Programmatic equivalent of an interaction, which was
   * empirically proven to always fix the stale geometry.
   */
  const forceGeometryReapply = useCallback(() => {
    geometryReapplyTick.value += 1
    // eslint-disable-next-line react-hooks/exhaustive-deps -- geometryReapplyTick is a stable shared-value ref
  }, [])

  return {
    backdropStyle,
    collapsedGlassStyle,
    containerStyle,
    expandedGlassStyle,
    flightGeometry,
    flightGlassStyle,
    forceGeometryReapply,
    fullScreenHeight,
    fullStyle,
    miniBarRestingStyle,
    miniBarStyle,
    progress,
    restingTransformStyle,
    screenHeight,
    screenWidth,
    settledExpanded,
    settledExpandedSv,
    sheetVisibilityStyle,
  }
}
