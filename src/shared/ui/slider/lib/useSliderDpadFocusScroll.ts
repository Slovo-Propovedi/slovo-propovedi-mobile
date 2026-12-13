import { useCallback, useMemo, useRef } from 'react'
import { isDpadNavigationPlatform } from '../../../lib/tv/isDpadNavigationPlatform'
import { type GetColumnScrollTarget } from './sliderScroll.types'

interface ScrollableList {
  scrollToOffset: (params: { animated: boolean; offset: number }) => void
}

interface SliderDpadFocusScroll {
  onFocusColumn: ((columnIndex: number) => void) | undefined
  scrollRef: (instance: unknown) => void
}

const isScrollableList = (instance: unknown): instance is ScrollableList =>
  typeof instance === 'object' &&
  instance !== null &&
  'scrollToOffset' in instance &&
  typeof instance.scrollToOffset === 'function'

/**
 * Android D-pad focus scroll for one horizontal slider row.
 *
 * The native focus engine treats the row as a plain ScrollView and scrolls a
 * freshly focused slide minimally into view on every focus move. The row
 * disables that scroll (`scrollsChildToFocus={false}`) and this hook owns the
 * offset instead, reusing the web clamped-centre formula: leading columns keep
 * the row still and it follows focus only past the middle.
 *
 * Off Android the native engine keeps its default and no focus scroll is
 * exposed; the ref is still forwarded so the web scroll-node resolver works.
 * @param getColumnScrollTarget - Clamped-centre scroll target of one column.
 * @param forwardScrollRef - Downstream list ref callback (web scroll node).
 */
export const useSliderDpadFocusScroll = (
  getColumnScrollTarget: GetColumnScrollTarget,
  forwardScrollRef: (instance: unknown) => void,
): SliderDpadFocusScroll => {
  const listRef = useRef<null | ScrollableList>(null)

  const scrollRef = useCallback(
    (instance: unknown) => {
      listRef.current = isScrollableList(instance) ? instance : null
      forwardScrollRef(instance)
    },
    [forwardScrollRef],
  )

  const onFocusColumn = useMemo(
    () =>
      isDpadNavigationPlatform()
        ? (columnIndex: number) => {
            const target = getColumnScrollTarget(columnIndex)
            if (target === null) return

            listRef.current?.scrollToOffset({ animated: true, offset: target })
          }
        : undefined,
    [getColumnScrollTarget],
  )

  return { onFocusColumn, scrollRef }
}
