import { getMiniPlayerGeometry } from './getMiniPlayerGeometry'

/** Screen/slot geometry of the two-phase mini → fullscreen cover flight. */
export interface ExpandArtworkFlight {
  endCenterX: number
  endCenterY: number
  fullSize: number
  miniCenterX: number
  miniSize: number
  pillHeight: number
  sheetLeft: number
  sheetTop: number
  windowHeight: number
}

/** Window plus mini-pill layout inputs the flight geometry derives from. */
interface ExpandArtworkFlightInput {
  barProgress: number
  contentWidth: number
  /** Fullscreen centre X of the fitted square; defaults to the window centre. */
  fullCenterX?: number
  /** Fullscreen centre Y of the fitted square; defaults to the middle area's centre. */
  fullCenterY?: number
  fullScreenHeight: number
  fullSize: number
  isWideLayout: boolean
  middleAreaHeight: number
  miniCenterXOffset: number
  miniSize: number
  screenWidth: number
  tabBarHeight: number
  wideBottomInset: number
}

/**
 * Derives the flight geometry from the same mini-pill geometry the expanding
 * sheet grows from, so the cover rest pose lands exactly on the pill slot.
 * Worklet-safe.
 * @param input - Window, bar state and layout constants.
 */
export const getExpandArtworkFlight = (input: ExpandArtworkFlightInput): ExpandArtworkFlight => {
  'worklet'
  const pill = getMiniPlayerGeometry({
    barProgress: input.barProgress,
    contentWidth: input.contentWidth,
    fullScreenHeight: input.fullScreenHeight,
    isWideLayout: input.isWideLayout,
    screenWidth: input.screenWidth,
    tabBarHeight: input.tabBarHeight,
    wideBottomInset: input.wideBottomInset,
  })

  return {
    endCenterX: input.fullCenterX ?? input.screenWidth / 2,
    endCenterY: input.fullCenterY ?? input.middleAreaHeight / 2,
    fullSize: input.fullSize,
    miniCenterX: pill.left + input.miniCenterXOffset,
    miniSize: input.miniSize,
    pillHeight: pill.height,
    sheetLeft: pill.left,
    sheetTop: pill.top,
    windowHeight: input.fullScreenHeight,
  }
}
