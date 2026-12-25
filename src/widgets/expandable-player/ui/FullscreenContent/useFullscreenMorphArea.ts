import { type RefObject, useCallback, useMemo, useState } from 'react'
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native'
import { useBarBottomPadding } from 'shared/ui/layout'
import { getFullscreenMiddleArea } from './useFullscreenCollapseStyles'

// A settled fullscreen middle area fills most of the seeded box; the
// proportional gate absorbs any model drift (font metrics, scale rounding)
// while the transient mini-pill layout stays far below it.
const SETTLED_AREA_MIN_RATIO = 0.75

/**
 * Middle-area box of the fullscreen morph. Seeded from the window so the first
 * commit already carries the real fullscreen cover slot; layout reports from
 * the expanding sheet's transient mini-sized box (zero or short height) are
 * ignored, and only a settled fullscreen measurement replaces the seed.
 * @param isSettledLayoutRef - Flag flipped once a settled layout is accepted.
 * @param onSettledLayout - Called on an accepted layout so the morph slots
 *   measure in the real fullscreen coordinate space.
 */
export const useFullscreenMorphArea = (
  isSettledLayoutRef: RefObject<boolean>,
  onSettledLayout: () => void,
) => {
  const { fontScale, height: windowHeight, width: windowWidth } = useWindowDimensions()
  const bottomPadding = useBarBottomPadding()
  const seededArea = useMemo(
    () =>
      getFullscreenMiddleArea(
        { height: windowHeight, width: windowWidth },
        bottomPadding,
        fontScale,
      ),
    [bottomPadding, fontScale, windowHeight, windowWidth],
  )
  const [area, setArea] = useState(seededArea)
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { height, width } = event.nativeEvent.layout
      if (!Number.isFinite(height) || !Number.isFinite(width)) return
      if (height <= 0 || width <= 0) return
      if (height < seededArea.height * SETTLED_AREA_MIN_RATIO) return

      isSettledLayoutRef.current = true
      setArea(current =>
        current.height === height && current.width === width ? current : { height, width },
      )
      onSettledLayout()
    },
    [isSettledLayoutRef, onSettledLayout, seededArea.height],
  )

  return { area, handleLayout }
}
