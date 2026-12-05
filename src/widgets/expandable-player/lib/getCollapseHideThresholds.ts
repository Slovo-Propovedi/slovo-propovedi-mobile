export interface CollapseHideThresholds {
  /** Collapse depth at which the header reaches the cover and its fade begins. */
  coverHideQ: number
  /** Collapse depth at which the header reaches the bottom content and its fade begins. */
  headerHideQ: number
}

interface CollapseHideThresholdsInput {
  /** Side of the square artwork (expanded fullscreen cover). */
  artworkSize: number
  /** Height of the bottom controls block pinned to the sheet's bottom edge. */
  controlsHeight: number
  /** Height of the header band pinned to the sheet's top edge. */
  headerHeight: number
  /** Collapsed pill height: `rest.top + rest.bottom`, i.e. `screenHeight - miniPlayerHeight`. */
  pillHeight: number
  /** Expanded fullscreen content height (the full-window sheet). */
  screenHeight: number
}

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Collapse depths (`q = 1 - progress`, 0 = fullscreen, 1 = collapsed pill) at
 * which the fullscreen content groups start fading out (fully hidden one fade
 * window later).
 *
 * Inside the shrinking clip box the top edge moves down by `rest.top * q`, the
 * box height is `S - pillHeight * q`, the header is pinned to the top, the
 * controls are pinned to the bottom and the square cover is centred between
 * them. The header reaches the cover when `headerH >= (H - C)/2 - A/2`, and the
 * bottom content when `headerH >= H - C`.
 *
 * Worklet-safe: used directly by animated opacity styles.
 * @param input - Screen, pill and chrome heights plus the artwork size.
 * @param input.artworkSize - Side of the square cover.
 * @param input.controlsHeight - Height of the bottom controls block.
 * @param input.headerHeight - Height of the pinned header band.
 * @param input.pillHeight - Collapsed pill height (`rest.top + rest.bottom`).
 * @param input.screenHeight - Expanded fullscreen content height.
 */
export const getCollapseHideThresholds = ({
  artworkSize,
  controlsHeight,
  headerHeight,
  pillHeight,
  screenHeight,
}: CollapseHideThresholdsInput): CollapseHideThresholds => {
  'worklet'
  if (pillHeight <= 0) return { coverHideQ: 0, headerHideQ: 0 }

  // Gap between the header's bottom edge and the top of the bottom controls in
  // the expanded fullscreen layout.
  const headerToControlsGapAtFullscreen = screenHeight - controlsHeight - headerHeight

  return {
    // Header crosses its own height plus the artwork to reach the cover.
    coverHideQ: clamp01(
      (headerToControlsGapAtFullscreen - headerHeight - artworkSize) / pillHeight,
    ),
    // Header crosses the whole gap to reach the bottom controls.
    headerHideQ: clamp01(headerToControlsGapAtFullscreen / pillHeight),
  }
}
