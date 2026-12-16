import { useMemo } from 'react'
import { FlatList, type GestureResponderEvent, Platform } from 'react-native'
import { buildSliderColumns } from './lib/buildSliderColumns'
import { type SliderFocusHandleRef } from './lib/sliderFocus.types'
import { useSliderDpadEntryFocus } from './lib/useSliderDpadEntryFocus'
import { useSliderLayoutViewport } from './lib/useSliderLayoutViewport'
import { useSliderScroll } from './lib/useSliderScroll'
import { useSliderScrollLayout } from './lib/useSliderScrollLayout'
import { SliderColumn } from './slider-column'
import {
  type SliderItemsElement,
  type SliderItemSize,
  type SliderItemTransform,
  type WhereIsSlideTitleLocated,
} from './slider-item/slider-item.types'
import {
  type SliderItemTextAlign,
  type SliderItemTextBackgroundStyle,
} from './slider-item-text/slider-item-text.types'
import { getSliderCardLayout, SLIDER_REST_INSET } from './slider-layout.lib'
import { sliderScrollHostStyle } from './slider.styles'

interface SliderFlatListProps<D extends object> {
  borderRadius?: boolean
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  /** Focus-roving handle shared with the slider root's arrow-key handler. */
  focusHandleRef: SliderFocusHandleRef
  isDescriptionTitleOnSlideLarge?: boolean
  items: SliderItemsElement<D>[]
  itemsRows: number
  itemsSize: SliderItemSize
  onPressItem?: (data: D, event: GestureResponderEvent) => void
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

export const SliderFlatList = <D extends object>({
  borderRadius,
  descriptionBackgroundStyle,
  focusHandleRef,
  isDescriptionTitleOnSlideLarge,
  items,
  itemsRows,
  itemsSize,
  onPressItem,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated,
}: SliderFlatListProps<D>) => {
  // The mapper clamps itemsRows, but a rogue value must never reach layout
  // arithmetic (Infinity/negative column counts would crash rendering).
  const rows = Number.isFinite(itemsRows) && itemsRows >= 1 ? itemsRows : 1
  const columnCount = Math.ceil(items.length / rows)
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
  const { getItemRef, isNativeFocusScrollDisabled, onFocusColumn, onScroll, scrollRef } =
    useSliderScroll(snapOffsets, maxTravelPx, focus, getColumnScrollTarget)
  const scrollHandler = onScroll ?? entryFocus?.handleScroll

  // The last column has no trailing gap, so its width differs from the stride.
  const getColumnWidth = (index: number) => (index === columnCount - 1 ? cardWidth : stride)

  return (
    <FlatList
      horizontal
      // Web: the browser makes the scroll host a focusable scroll container and
      // paints its own light-blue ring around the whole strip. The slider's entry
      // tab stop is the first slide, so the host is kept out of the tab order and
      // never draws a UA outline; keydowns from the slides still bubble here.
      {...(Platform.OS === 'web' ? { style: sliderScrollHostStyle, tabIndex: -1 } : {})}
      // Android: slide focus owns the row scroll (dead-zone formula).
      {...(isNativeFocusScrollDisabled ? { scrollsChildToFocus: false } : {})}
      data={columns}
      windowSize={5}
      ref={scrollRef}
      decelerationRate='fast'
      snapToOffsets={snapOffsets}
      onLayout={onMeasuredWidthChange}
      showsHorizontalScrollIndicator={false}
      keyExtractor={(_, index) => String(index)}
      initialNumToRender={Math.ceil(layoutViewport / stride) + 1}
      contentContainerStyle={{ paddingHorizontal: SLIDER_REST_INSET }}
      {...(scrollHandler === undefined ? {} : { onScroll: scrollHandler, scrollEventThrottle: 16 })}
      getItemLayout={(_, index) => ({
        index,
        length: getColumnWidth(index),
        offset: SLIDER_REST_INSET + stride * index,
      })}
      renderItem={({ index, item: column }) => (
        <SliderColumn
          column={column}
          columnIndex={index}
          itemsSize={itemsSize}
          transform={transform}
          cardWidth={cardWidth}
          entryFocus={entryFocus}
          onPressItem={onPressItem}
          borderRadius={borderRadius}
          onFocusColumn={onFocusColumn}
          columnStartIndex={index * rows}
          titleTextAlign={titleTextAlign}
          cellWidth={getColumnWidth(index)}
          whereIsSlideTitleLocated={whereIsSlideTitleLocated}
          descriptionBackgroundStyle={descriptionBackgroundStyle}
          getItemRef={Platform.OS === 'web' ? getItemRef : undefined}
          isDescriptionTitleOnSlideLarge={isDescriptionTitleOnSlideLarge}
        />
      )}
    />
  )
}
