import { useMemo } from 'react'
import { useSliderDpadGate } from '../slider-dpad-gate-context'
import { type SliderItemsElement, type SliderItemSize } from '../slider-item/slider-item.types'
import { getSliderCardLayout } from '../slider-layout.lib'
import { buildSliderColumns } from './buildSliderColumns'
import { type SliderFocusHandleRef } from './sliderFocus.types'
import { useSliderDpadEntryFocus } from './useSliderDpadEntryFocus'
import { useSliderDpadListShape } from './useSliderDpadListShape'
import { useSliderLayoutViewport } from './useSliderLayoutViewport'
import { useSliderScroll } from './useSliderScroll'
import { useSliderScrollLayout } from './useSliderScrollLayout'

/**
 * Layout and keyboard-focus state of one slider row: column grouping, viewport
 * measurements, scroll hooks and the web/D-pad routing bindings.
 * @param options - Row items and focus wiring.
 * @param options.dpadSliderIndex - D-pad render-order index in the listen chain.
 * @param options.focusHandleRef - Shared arrow-key focus handle.
 * @param options.items - Slide data elements.
 * @param options.itemsRows - Slides per column.
 * @param options.itemsSize - Card size variant.
 * @returns Model consumed by the slider view and column renderer.
 */
export const useSliderFlatListModel = <D extends object>({
  dpadSliderIndex,
  focusHandleRef,
  items,
  itemsRows,
  itemsSize,
}: {
  dpadSliderIndex?: number
  focusHandleRef: SliderFocusHandleRef
  items: SliderItemsElement<D>[]
  itemsRows: number
  itemsSize: SliderItemSize
}) => {
  // The mapper clamps itemsRows, but a rogue value must never reach layout
  // arithmetic (Infinity/negative column counts would crash rendering).
  const rows = Number.isFinite(itemsRows) && itemsRows >= 1 ? itemsRows : 1
  const columnCount = Math.ceil(items.length / rows)
  const dpadGrid = useSliderDpadListShape({
    chain: useSliderDpadGate()?.chain,
    columnCount,
    itemCount: items.length,
    rows,
    sliderIndex: dpadSliderIndex,
  })
  const columns = useMemo(
    () => buildSliderColumns(items, rows, columnCount),
    [columnCount, items, rows],
  )
  const { layoutViewport, measuredWidth, onMeasuredWidthChange } = useSliderLayoutViewport()
  const { cardWidth, stride } = useMemo(
    () => getSliderCardLayout(itemsSize, layoutViewport),
    [itemsSize, layoutViewport],
  )
  const viewportWidth = measuredWidth ?? layoutViewport
  const { getColumnScrollTarget, maxTravelPx, snapOffsets } = useSliderScrollLayout({
    cardWidth,
    columnCount,
    stride,
    viewportWidth,
  })
  const focus = { columnCount, focusHandleRef, itemCount: items.length, rows }
  const entryFocus = useSliderDpadEntryFocus(items.length)
  const scroll = useSliderScroll(snapOffsets, maxTravelPx, focus, getColumnScrollTarget)
  const scrollHandler = scroll.onScroll ?? entryFocus?.handleScroll
  // The last column has no trailing gap, so its width differs from the stride.
  const getColumnWidth = (index: number) => (index === columnCount - 1 ? cardWidth : stride)

  return {
    ...scroll,
    cardWidth,
    columns,
    dpadGrid,
    entryFocus,
    getColumnWidth,
    layoutViewport,
    onMeasuredWidthChange,
    onScroll: scrollHandler,
    rows,
    snapOffsets,
    stride,
  }
}
