import { useMemo } from 'react'
import { type GestureResponderEvent, Platform, StyleSheet, View } from 'react-native'
import { INDENTS } from '../theme/themed'
import { type SliderItemRefGetter } from './lib/sliderFocus.types'
import { type SliderDpadEntryFocus } from './lib/useSliderDpadEntryFocus'
import { SliderItem } from './slider-item/slider-item'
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
  borderRadius?: boolean
  cardWidth: number
  cellWidth: number
  column: SliderItemsElement<D>[]
  /** Zero-based column position in the row. */
  columnIndex: number
  /** Global index of this column's first item (columnIndex × itemsRows). */
  columnStartIndex: number
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  /** Android D-pad entry gate of the slider row. */
  entryFocus?: SliderDpadEntryFocus
  /** Web focus roving: per-slide host-element registration. */
  getItemRef?: SliderItemRefGetter
  isDescriptionTitleOnSlideLarge?: boolean
  itemsSize: SliderItemSize
  /** Android D-pad: scroll the column into the dead zone when a slide focuses. */
  onFocusColumn?: (columnIndex: number) => void
  onPressItem?: (data: D, event: GestureResponderEvent) => void
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

const SLIDER_ITEM_ID = 'slider-item'

// Web tab order is header → first slide → next header: only the slider's very
// first rendered slide stays a tab stop, every other slide needs the arrows.
const getItemTabIndex = (globalItemIndex: number): -1 | 0 | undefined =>
  Platform.OS === 'web' ? (globalItemIndex === 0 ? 0 : -1) : undefined

export const SliderColumn = <D extends object>({
  borderRadius,
  cardWidth,
  cellWidth,
  column,
  columnIndex,
  columnStartIndex,
  descriptionBackgroundStyle,
  entryFocus,
  getItemRef,
  isDescriptionTitleOnSlideLarge,
  itemsSize,
  onFocusColumn,
  onPressItem,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated,
}: SliderColumnProps<D>) => {
  // Every slide of the column reveals the same column scroll target.
  const onSlideFocus = useMemo(
    () => (onFocusColumn === undefined ? undefined : () => onFocusColumn(columnIndex)),
    [columnIndex, onFocusColumn],
  )

  return (
    <View style={{ width: cellWidth }}>
      <View style={styles.column}>
        {column.map(
          (
            { artwork, artworkIcon, blurhash, data, description, imageHeight, imageWidth, title },
            itemIndex,
          ) => (
            <SliderItem
              title={title}
              key={itemIndex}
              size={itemsSize}
              artwork={artwork}
              blurhash={blurhash}
              transform={transform}
              cardWidth={cardWidth}
              imageWidth={imageWidth}
              testID={SLIDER_ITEM_ID}
              imageHeight={imageHeight}
              artworkIcon={artworkIcon}
              description={description}
              borderRadius={borderRadius}
              onSlideFocus={onSlideFocus}
              titleTextAlign={titleTextAlign}
              onPress={event => onPressItem?.(data, event)}
              whereIsSlideTitleLocated={whereIsSlideTitleLocated}
              descriptionBackgroundStyle={descriptionBackgroundStyle}
              tabIndex={getItemTabIndex(columnStartIndex + itemIndex)}
              isDescriptionTitleOnSlideLarge={isDescriptionTitleOnSlideLarge}
              itemRef={
                getItemRef?.(columnStartIndex + itemIndex) ??
                entryFocus?.getEntryRef(columnStartIndex + itemIndex)
              }
              focusGate={
                entryFocus === undefined
                  ? undefined
                  : {
                      onBlur: entryFocus.handleBlur,
                      onFocus: acceptFocus =>
                        entryFocus.handleFocus(columnStartIndex + itemIndex, acceptFocus),
                    }
              }
            />
          ),
        )}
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
