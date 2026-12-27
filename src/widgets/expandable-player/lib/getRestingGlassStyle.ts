import { getMiniPlayerGeometry } from './getMiniPlayerGeometry'

interface RestingGlassStyleInput {
  /** Whether the bottom bar is collapsed into a single row. */
  barCollapsed: boolean
  /** Chrome content width the resting pill is sized from; defaults to `screenWidth`. */
  contentWidth?: number
  expanded: boolean
  fullScreenHeight: number
  isWideLayout?: boolean
  screenWidth: number
  tabBarHeight: number
  wideBottomInset: number
}

/**
 * Non-animated resting LAYOUT of the hardware-blur glass layer for the current
 * React state, committed through the React shadow tree (which never drops
 * updates — unlike Reanimated JS-triggered commits, Issue #63). This layer is
 * only visible at a settled rest (the moving flight glass is the native
 * `FlightGlassLayer`), so it carries no per-frame layout animation and
 * exactly matches the resting pill/sheet silhouette at both ends. It returns
 * an EXPLICIT `height` from the same `getMiniPlayerGeometry` source the flight
 * rect uses (never a parent-relative `bottom` stretch), so the resting rect is
 * bit-identical to `getFlightSheetRect` at p=0/p=1 regardless of the host box.
 * @param input - Input geometry parameters.
 * @param input.barCollapsed - Whether the bottom bar is collapsed to one row.
 * @param input.contentWidth - Width the resting pill is sized from; defaults to `screenWidth`.
 * @param input.expanded - Whether the player is expanded to fullscreen.
 * @param input.fullScreenHeight - Full device screen height.
 * @param input.isWideLayout - Whether the wide layout applies.
 * @param input.screenWidth - Current window width.
 * @param input.tabBarHeight - Measured height of the floating tab row.
 * @param input.wideBottomInset - The chrome's bottom padding, the wide pill's rest line.
 */
export const getRestingGlassStyle = ({
  barCollapsed,
  contentWidth,
  expanded,
  fullScreenHeight,
  isWideLayout = false,
  screenWidth,
  tabBarHeight,
  wideBottomInset,
}: RestingGlassStyleInput) => {
  if (expanded)
    return {
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      height: fullScreenHeight,
      left: 0,
      top: 0,
      // The fullscreen sheet always spans the LIVE window, never the base.
      width: screenWidth,
    }

  const geometry = getMiniPlayerGeometry({
    barProgress: barCollapsed ? 1 : 0,
    contentWidth,
    fullScreenHeight,
    isWideLayout,
    screenWidth,
    tabBarHeight,
    wideBottomInset,
  })

  return {
    borderBottomLeftRadius: geometry.radius,
    borderBottomRightRadius: geometry.radius,
    borderTopLeftRadius: geometry.radius,
    borderTopRightRadius: geometry.radius,
    height: geometry.height,
    left: geometry.left,
    top: geometry.top,
    width: geometry.width,
  }
}
