import { type ContainerTransform } from './getContainerTransformStyle'
import { getMiniPlayerGeometry } from './getMiniPlayerGeometry'

const IDENTITY_TRANSFORM: ContainerTransform = [
  { translateX: 0 },
  { translateY: 0 },
  { scaleX: 1 },
  { scaleY: 1 },
]

interface RestingTransformStyleInput {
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
 * Non-animated resting TRANSFORM of the fullscreen-laid-out container for the
 * current React state, committed through the React shadow tree (which never
 * drops updates — unlike Reanimated JS-triggered commits, Issue #63). The
 * animated containerStyle overrides it during transitions; at rest both layers
 * agree. Expanded rest is the exact identity; the collapsed rest maps the
 * fullscreen box onto the pill rect with the same mapping the flight uses
 * (translate to the rest corner, per-axis scale to the rest size).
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
export const getRestingTransformStyle = ({
  barCollapsed,
  contentWidth,
  expanded,
  fullScreenHeight,
  isWideLayout = false,
  screenWidth,
  tabBarHeight,
  wideBottomInset,
}: RestingTransformStyleInput): { transform: ContainerTransform } => {
  if (expanded) return { transform: IDENTITY_TRANSFORM }

  const rest = getMiniPlayerGeometry({
    barProgress: barCollapsed ? 1 : 0,
    contentWidth,
    fullScreenHeight,
    isWideLayout,
    screenWidth,
    tabBarHeight,
    wideBottomInset,
  })

  return {
    transform: [
      { translateX: rest.left },
      { translateY: rest.top },
      { scaleX: rest.width / screenWidth },
      { scaleY: rest.height / fullScreenHeight },
    ],
  }
}
