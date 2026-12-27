import { type RefObject, useCallback, useMemo, useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import { useBarBottomPadding } from 'shared/ui/layout'
import { usePlayerWindowSize } from '../../model/usePlayerWindowSize'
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
  const { fontScale, height: windowHeight, width: windowWidth } = usePlayerWindowSize()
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
  // The measured area is only valid for the window it was measured in: a
  // rotation adopts the new seed in the SAME render (no seed→layout double
  // commit), and the next settled layout re-measures for the new window.
  const seedKey = `${windowWidth}x${windowHeight}`
  const [measured, setMeasured] = useState<{
    height: number
    seedKey: string
    width: number
  } | null>(null)
  const area =
    measured !== null && measured.seedKey === seedKey
      ? { height: measured.height, width: measured.width }
      : seededArea
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { height, width } = event.nativeEvent.layout
      if (!Number.isFinite(height) || !Number.isFinite(width)) return
      if (height <= 0 || width <= 0) return
      if (height < seededArea.height * SETTLED_AREA_MIN_RATIO) return

      isSettledLayoutRef.current = true
      setMeasured(current =>
        current !== null &&
        current.seedKey === seedKey &&
        current.height === height &&
        current.width === width
          ? current
          : { height, seedKey, width },
      )
      onSettledLayout()
    },
    [isSettledLayoutRef, onSettledLayout, seedKey, seededArea.height],
  )

  return { area, handleLayout }
}
