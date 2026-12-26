import { getMiniPlayerGeometry } from './getMiniPlayerGeometry'

interface ContainerGeometryInput {
  barProgress: number
  /** Chrome content width the resting pill is sized from; defaults to `screenWidth`. */
  contentWidth?: number
  fullScreenHeight: number
  isWideLayout?: boolean
  /** Expand/collapse progress: 0 = mini pill, 1 = fullscreen. */
  progress: number
  screenWidth: number
  tabBarHeight: number
  /** The chrome's bottom padding, the wide pill's rest line. */
  wideBottomInset: number
}

/**
 * LEGACY layout model of the container during the expand/collapse transition,
 * kept test-only as the golden-parity oracle for the transform model
 * (`getContainerTransformStyle`, `getGlassCapsuleRadii`, expand-stage tests).
 * Production geometry is the static fullscreen box mapped by
 * `getContainerTransformStyle`, and the capsule radius comes from
 * `getContainerRestRadius`. The start geometry is the CURRENT mini pill
 * (expanded or collapsed bar), not a fixed bottom — expanding from the
 * collapsed bottom line therefore lifts the pill out of the row smoothly
 * instead of jumping to the detached position first.
 * Worklet-safe: parity tests evaluate it in the same worklet context as the
 * transform model.
 * @param input - Morph progress, expand progress and screen geometry.
 * @param input.barProgress - Bottom-bar morph progress (0 = expanded pill, 1 = collapsed row).
 * @param input.contentWidth - Width the resting pill is sized from; defaults to `screenWidth`.
 * @param input.fullScreenHeight - Full device screen height.
 * @param input.isWideLayout - Whether the wide layout applies.
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.screenWidth - Current window width.
 * @param input.tabBarHeight - Measured height of the floating tab row.
 * @param input.wideBottomInset - The chrome's bottom padding, the wide pill's rest line.
 */
export const getContainerGeometryStyle = ({
  barProgress,
  contentWidth,
  fullScreenHeight,
  isWideLayout = false,
  progress,
  screenWidth,
  tabBarHeight,
  wideBottomInset,
}: ContainerGeometryInput) => {
  'worklet'
  const expand = Math.min(Math.max(progress, 0), 1)
  const rest = getMiniPlayerGeometry({
    barProgress,
    contentWidth,
    fullScreenHeight,
    isWideLayout,
    screenWidth,
    tabBarHeight,
    wideBottomInset,
  })

  return {
    borderBottomLeftRadius: rest.radius * (1 - expand),
    borderBottomRightRadius: rest.radius * (1 - expand),
    borderTopLeftRadius: rest.radius * (1 - expand),
    borderTopRightRadius: rest.radius * (1 - expand),
    bottom: rest.bottom * (1 - expand),
    left: rest.left * (1 - expand),
    top: rest.top * (1 - expand),
    // The fullscreen sheet spans the LIVE window: only the squeezed mini pill
    // is sized from the frozen chrome base.
    width: rest.width + (screenWidth - rest.width) * expand,
  }
}
