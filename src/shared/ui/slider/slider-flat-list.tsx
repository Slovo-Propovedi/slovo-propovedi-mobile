import { type GestureResponderEvent, Platform } from 'react-native'
import { type SliderFocusHandleRef } from './lib/sliderFocus.types'
import { useSliderFlatListModel } from './lib/useSliderFlatListModel'
import { SliderColumn } from './slider-column'
import { SliderFlatListView } from './slider-flat-list-view'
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

interface SliderFlatListProps<D extends object> {
  borderRadius?: boolean | number
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  /** Android D-pad: explicit render-order index in the listen slider chain. */
  dpadSliderIndex?: number
  /** Focus-roving handle shared with the slider root's arrow-key handler. */
  focusHandleRef: SliderFocusHandleRef
  isDescriptionTitleOnSlideLarge?: boolean
  items: SliderItemsElement<D>[]
  itemsRows: number
  itemsSize: SliderItemSize
  onPressItem?: (data: D, event: GestureResponderEvent) => void
  textColor?: string
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

export const SliderFlatList = <D extends object>({
  borderRadius,
  descriptionBackgroundStyle,
  dpadSliderIndex,
  focusHandleRef,
  isDescriptionTitleOnSlideLarge,
  items,
  itemsRows,
  itemsSize,
  onPressItem,
  textColor,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated,
}: SliderFlatListProps<D>) => {
  const model = useSliderFlatListModel({
    dpadSliderIndex,
    focusHandleRef,
    items,
    itemsRows,
    itemsSize,
  })
  const renderColumn = ({ index, item }: { index: number; item: SliderItemsElement<D>[] }) => (
    <SliderColumn
      column={item}
      columnIndex={index}
      itemsSize={itemsSize}
      transform={transform}
      textColor={textColor}
      onPressItem={onPressItem}
      dpadGrid={model.dpadGrid}
      cardWidth={model.cardWidth}
      borderRadius={borderRadius}
      entryFocus={model.entryFocus}
      titleTextAlign={titleTextAlign}
      dpadSliderIndex={dpadSliderIndex}
      onFocusColumn={model.onFocusColumn}
      columnStartIndex={index * model.rows}
      cellWidth={model.getColumnWidth(index)}
      whereIsSlideTitleLocated={whereIsSlideTitleLocated}
      descriptionBackgroundStyle={descriptionBackgroundStyle}
      isDescriptionTitleOnSlideLarge={isDescriptionTitleOnSlideLarge}
      getItemRef={Platform.OS === 'web' ? model.getItemRef : undefined}
      onItemFocus={Platform.OS === 'web' ? model.onItemFocus : undefined}
      getItemTabIndex={Platform.OS === 'web' ? model.getItemTabIndex : undefined}
    />
  )

  return (
    <SliderFlatListView
      stride={model.stride}
      columns={model.columns}
      onScroll={model.onScroll}
      renderItem={renderColumn}
      scrollRef={model.scrollRef}
      snapOffsets={model.snapOffsets}
      getColumnWidth={model.getColumnWidth}
      layoutViewport={model.layoutViewport}
      onLayout={model.onMeasuredWidthChange}
      isNativeFocusScrollDisabled={model.isNativeFocusScrollDisabled}
    />
  )
}
