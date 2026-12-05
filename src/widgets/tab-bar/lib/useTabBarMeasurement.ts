import { useAction } from '@reatom/npm-react'
import { useLayoutEffect } from 'react'
import {
  BAR_ROW_MIN_HEIGHT,
  setTabBarHeight,
  useBarBottomPadding,
  useIsWideLayout,
  WIDE_BAR_ROW_HEIGHT,
} from 'shared/ui/layout'

/**
 * Publishes the floating tab row's height and returns the row's bottom padding.
 *
 * The height is DERIVED, not measured: the row is a fixed content box
 * (`BAR_ROW_MIN_HEIGHT`, or `WIDE_BAR_ROW_HEIGHT` in the wide layout) plus the
 * chrome's constant bottom padding, so it lands in the same commit as the row
 * padding and is constant per layout mode. A late bottom-inset delivery cannot
 * grow it, so the circle, the pill and every screen's bottom padding land once.
 */
export const useTabBarMeasurement = () => {
  const bottomPadding = useBarBottomPadding()
  const isWide = useIsWideLayout()
  const derivedHeight = (isWide ? WIDE_BAR_ROW_HEIGHT : BAR_ROW_MIN_HEIGHT) + bottomPadding
  const publishTabBarHeight = useAction(setTabBarHeight)

  useLayoutEffect(() => {
    publishTabBarHeight(derivedHeight)
  }, [derivedHeight, publishTabBarHeight])

  return { bottomPadding }
}
