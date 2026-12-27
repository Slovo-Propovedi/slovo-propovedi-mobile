import { useMemo } from 'react'
import { isTVPlatform } from 'shared/lib/tv'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getHealedMiniBarRestingStyle } from '../lib/getHealedMiniBarRestingStyle'
import { getRestingGlassStyle } from '../lib/getRestingGlassStyle'
import { getRestingTransformStyle } from '../lib/getRestingTransformStyle'

interface UseRestingStylesInput {
  /** Bar state the morph has settled into (see `useAtomMorphDriver(oneLineBarMorphDriver)`). */
  barCollapsed: boolean
  /** Chrome content width the compact mini pill is sized from (the layout base). */
  contentWidth: number
  expanded: boolean
  fullScreenHeight: number
  screenWidth: number
  tabBarHeight: number
  /** The chrome's bottom padding, the wide pill's rest line. */
  wideBottomInset: number
}

/**
 * React-committed (shadow-tree) resting geometry for the container transform,
 * the glass layout layer and the mini pill, restated for the SETTLED bar and
 * expand state. The callers feed the settled state (not the live props), so
 * while a morph is in flight this layer carries the START pose — never the
 * destination a frame early — and the animated layer drives toward the target
 * on top of it. At settle both layers agree in the destination state up to the
 * one-physical-pixel `MINI_BAR_RESTING_HEAL_DP` width restatement the pill
 * carries on purpose.
 *
 * In the wide layout the bar-collapse axis is forced to the expanded pose: the
 * tab island is anchored to the top, so the pill never folds into a bottom row.
 * @param input - Player state and screen geometry.
 * @param input.barCollapsed - Bar state whose morph has already completed (the start state mid-morph).
 * @param input.contentWidth - Width the compact mini pill is sized from (the frozen layout base).
 * @param input.expanded - Whether the player is expanded to fullscreen.
 * @param input.fullScreenHeight - Full device screen height.
 * @param input.screenWidth - Current window width (position and the fullscreen sheet).
 * @param input.tabBarHeight - Measured height of the floating tab row.
 * @param input.wideBottomInset - The chrome's bottom padding, the wide pill's rest line.
 */
export const useRestingStyles = ({
  barCollapsed,
  contentWidth,
  expanded,
  fullScreenHeight,
  screenWidth,
  tabBarHeight,
  wideBottomInset,
}: UseRestingStylesInput) => {
  // Same viewport + predicate as the flight worklets read from their shared
  // channels: the resting styles and the moving rect can never pick different
  // layout modes for the same window.
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, isTVPlatform())
  // Wide has no bottom row to fold into: the expanded pose is the only pose.
  const restingBarCollapsed = isWideLayout ? false : barCollapsed

  return useMemo(() => {
    const restingTransformStyle = getRestingTransformStyle({
      barCollapsed: restingBarCollapsed,
      contentWidth,
      expanded,
      fullScreenHeight,
      isWideLayout,
      screenWidth,
      tabBarHeight,
      wideBottomInset,
    })
    const glassInput = {
      barCollapsed: restingBarCollapsed,
      contentWidth,
      fullScreenHeight,
      isWideLayout,
      screenWidth,
      tabBarHeight,
      wideBottomInset,
    }
    const collapsedGlassStyle = getRestingGlassStyle({ ...glassInput, expanded: false })
    const expandedGlassStyle = getRestingGlassStyle({ ...glassInput, expanded: true })
    // The committed width must differ from the UI-thread value for Yoga to
    // re-lay the marquee box out (see getHealedMiniBarRestingStyle).
    const miniBarRestingStyle = getHealedMiniBarRestingStyle(
      {
        barProgress: restingBarCollapsed ? 1 : 0,
        contentWidth,
        fullScreenHeight,
        isWideLayout,
        screenWidth,
        tabBarHeight,
        wideBottomInset,
      },
      restingBarCollapsed,
    )

    return { collapsedGlassStyle, expandedGlassStyle, miniBarRestingStyle, restingTransformStyle }
  }, [
    contentWidth,
    expanded,
    fullScreenHeight,
    isWideLayout,
    restingBarCollapsed,
    screenWidth,
    tabBarHeight,
    wideBottomInset,
  ])
}
