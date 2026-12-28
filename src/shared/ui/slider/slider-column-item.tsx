import { type GestureResponderEvent, Platform } from 'react-native'
import { type SliderDpadChain } from './lib/sliderDpadChain.types'
import { getSliderCardDpadRoutes, type SliderDpadGrid } from './lib/sliderDpadRoutes'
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

interface SliderColumnItemProps<D extends object> {
  borderRadius?: boolean | number
  cardWidth: number
  columnStartIndex: number
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  dpadChain?: SliderDpadChain
  dpadGrid?: SliderDpadGrid
  dpadSliderIndex?: number
  entryFocus?: SliderDpadEntryFocus
  getItemRef?: SliderItemRefGetter
  getItemTabIndex?: (globalIndex: number) => -1 | 0 | undefined
  isDescriptionTitleOnSlideLarge?: boolean
  item: SliderItemsElement<D>
  itemIndex: number
  itemsSize: SliderItemSize
  onItemFocus?: (globalIndex: number) => void
  onPressItem?: (data: D, event: GestureResponderEvent) => void
  onSlideFocus?: () => void
  textColor?: string
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

const SLIDER_ITEM_ID = 'slider-item'

const getDefaultItemTabIndex = (): -1 | undefined => (Platform.OS === 'web' ? -1 : undefined)

export const SliderColumnItem = <D extends object>({
  borderRadius,
  cardWidth,
  columnStartIndex,
  descriptionBackgroundStyle,
  dpadChain,
  dpadGrid,
  dpadSliderIndex,
  entryFocus,
  getItemRef,
  getItemTabIndex,
  isDescriptionTitleOnSlideLarge,
  item,
  itemIndex,
  itemsSize,
  onItemFocus,
  onPressItem,
  onSlideFocus,
  textColor,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated,
}: SliderColumnItemProps<D>) => {
  const { artwork, artworkIcon, blurhash, data, description, imageHeight, imageWidth, title } = item
  const globalIndex = columnStartIndex + itemIndex
  const dpadRoutes =
    dpadChain !== undefined && dpadGrid !== undefined && dpadSliderIndex !== undefined
      ? getSliderCardDpadRoutes({
          chain: dpadChain,
          globalIndex,
          grid: dpadGrid,
          sliderIndex: dpadSliderIndex,
        })
      : undefined
  const dpadChainRef =
    dpadChain !== undefined && dpadSliderIndex !== undefined
      ? dpadChain.getCardRef(dpadSliderIndex, globalIndex)
      : undefined

  return (
    <SliderItem
      title={title}
      size={itemsSize}
      artwork={artwork}
      blurhash={blurhash}
      transform={transform}
      cardWidth={cardWidth}
      textColor={textColor}
      imageWidth={imageWidth}
      testID={SLIDER_ITEM_ID}
      imageHeight={imageHeight}
      artworkIcon={artworkIcon}
      description={description}
      borderRadius={borderRadius}
      dpadChainRef={dpadChainRef}
      onSlideFocus={onSlideFocus}
      titleTextAlign={titleTextAlign}
      nextFocusUp={dpadRoutes?.nextFocusUp}
      nextFocusDown={dpadRoutes?.nextFocusDown}
      nextFocusLeft={dpadRoutes?.nextFocusLeft}
      nextFocusRight={dpadRoutes?.nextFocusRight}
      onPress={event => onPressItem?.(data, event)}
      whereIsSlideTitleLocated={whereIsSlideTitleLocated}
      descriptionBackgroundStyle={descriptionBackgroundStyle}
      isDescriptionTitleOnSlideLarge={isDescriptionTitleOnSlideLarge}
      itemRef={getItemRef?.(globalIndex) ?? entryFocus?.getEntryRef(globalIndex)}
      onItemFocus={onItemFocus === undefined ? undefined : () => onItemFocus(globalIndex)}
      tabIndex={
        getItemTabIndex === undefined ? getDefaultItemTabIndex() : getItemTabIndex(globalIndex)
      }
      focusGate={
        entryFocus === undefined
          ? undefined
          : {
              onBlur: entryFocus.handleBlur,
              onFocus: acceptFocus => entryFocus.handleFocus(globalIndex, acceptFocus),
            }
      }
    />
  )
}
