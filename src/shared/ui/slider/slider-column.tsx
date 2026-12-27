import { useMemo } from 'react'
import { type GestureResponderEvent, StyleSheet, View } from 'react-native'
import { INDENTS } from '../theme/themed'
import { type SliderDpadGrid } from './lib/sliderDpadRoutes'
import { type SliderItemRefGetter } from './lib/sliderFocus.types'
import { type SliderDpadEntryFocus } from './lib/useSliderDpadEntryFocus'
import { SliderColumnItem } from './slider-column-item'
import { useSliderDpadGate } from './slider-dpad-gate-context'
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

interface SliderColumnProps<D extends object> {
  borderRadius?: boolean | number
  cardWidth: number
  cellWidth: number
  column: SliderItemsElement<D>[]
  /** Zero-based column position in the row. */
  columnIndex: number
  /** Global index of this column's first item (columnIndex × itemsRows). */
  columnStartIndex: number
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  /** Android D-pad: grid shape of the slider row. */
  dpadGrid?: SliderDpadGrid
  /** Android D-pad: explicit render-order index in the listen slider chain. */
  dpadSliderIndex?: number
  entryFocus?: SliderDpadEntryFocus
  /** Web focus roving: per-slide host-element registration. */
  getItemRef?: SliderItemRefGetter
  /** Web focus roving: roving tab stop (0 on the remembered card, -1 elsewhere). */
  getItemTabIndex?: (globalIndex: number) => -1 | 0 | undefined
  isDescriptionTitleOnSlideLarge?: boolean
  itemsSize: SliderItemSize
  /** Android D-pad: scroll the column into the dead zone on focus. */
  onFocusColumn?: (columnIndex: number) => void
  /** Web focus roving: records the focused card as the slider's tab stop. */
  onItemFocus?: (globalIndex: number) => void
  onPressItem?: (data: D, event: GestureResponderEvent) => void
  textColor?: string
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

export const SliderColumn = <D extends object>({
  borderRadius,
  cardWidth,
  cellWidth,
  column,
  columnIndex,
  columnStartIndex,
  descriptionBackgroundStyle,
  dpadGrid,
  dpadSliderIndex,
  entryFocus,
  getItemRef,
  getItemTabIndex,
  isDescriptionTitleOnSlideLarge,
  itemsSize,
  onFocusColumn,
  onItemFocus,
  onPressItem,
  textColor,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated,
}: SliderColumnProps<D>) => {
  const dpadChain = useSliderDpadGate()?.chain
  const onSlideFocus = useMemo(
    () => (onFocusColumn === undefined ? undefined : () => onFocusColumn(columnIndex)),
    [columnIndex, onFocusColumn],
  )

  return (
    <View style={{ width: cellWidth }}>
      <View style={styles.column}>
        {column.map((item, itemIndex) => (
          <SliderColumnItem
            item={item}
            key={itemIndex}
            dpadGrid={dpadGrid}
            cardWidth={cardWidth}
            dpadChain={dpadChain}
            itemIndex={itemIndex}
            itemsSize={itemsSize}
            transform={transform}
            textColor={textColor}
            entryFocus={entryFocus}
            getItemRef={getItemRef}
            onItemFocus={onItemFocus}
            onPressItem={onPressItem}
            borderRadius={borderRadius}
            onSlideFocus={onSlideFocus}
            titleTextAlign={titleTextAlign}
            dpadSliderIndex={dpadSliderIndex}
            getItemTabIndex={getItemTabIndex}
            columnStartIndex={columnStartIndex}
            whereIsSlideTitleLocated={whereIsSlideTitleLocated}
            descriptionBackgroundStyle={descriptionBackgroundStyle}
            isDescriptionTitleOnSlideLarge={isDescriptionTitleOnSlideLarge}
          />
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  column: {
    flexDirection: 'column-reverse',
    gap: INDENTS.middle,
  },
})
