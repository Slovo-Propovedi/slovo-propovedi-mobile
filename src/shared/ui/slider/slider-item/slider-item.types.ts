import { type ReactNode } from 'react'
import {
  type GestureResponderEvent,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import {
  type SliderItemTextAlign,
  type SliderItemTextBackgroundStyle,
} from '../slider-item-text/slider-item-text.types'

export enum SliderItemSize {
  Large = 'large',
  Middle = 'middle',
  Small = 'small',
  XLarge = 'xLarge',
}

export enum SliderItemTransform {
  High = 'high',
  Short = 'short',
}

export enum WhereIsSlideTitleLocated {
  Both = 'bothOnAndUnder',
  On = 'on',
  Under = 'under',
}

export interface SliderItemProps {
  artwork: null | string | undefined
  /** Нода вместо обложки: рендерится поверх тематической подложки (иконка и т.п.). */
  artworkIcon?: ReactNode
  /** BlurHash обложки: заглушка, пока картинка грузится. */
  blurhash?: null | string
  /** Радиус карточки; число — явный радиус, `undefined` трактуется как `true`. */
  borderRadius?: boolean | number
  /** Точная ширина от слайдера после замера; без неё — оценка по дефолтному вьюпорту. */
  cardWidth?: number
  /** Описание плейлиста на карточке; пустая строка не рендерится. */
  description?: string
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  /** Android D-pad chain: registers this card's host in the ordered slider chain. */
  dpadChainRef?: (node: null | ViewInstance) => void
  /** Android D-pad entry gate of the row (null on other platforms). */
  focusGate?: {
    onBlur: () => void
    onFocus: (acceptFocus: () => void) => void
  }
  /** Высота оригинала: аспект декодирования заглушки. */
  imageHeight?: null | number
  /** Ширина оригинала: аспект декодирования заглушки. */
  imageWidth?: null | number
  isDescriptionTitleOnSlideLarge?: boolean
  /** Web focus roving: the slider list registers this slide's host element. */
  itemRef?: (instance: unknown) => void
  /** Android D-pad explicit next-focus routes. */
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusRight?: number
  nextFocusUp?: number
  onItemFocus?: () => void
  onLongPress?: (event: GestureResponderEvent) => void
  onPress?: (event: GestureResponderEvent) => void
  /** Android D-pad: scrolls the slide's column into the focus dead zone. */
  onSlideFocus?: () => void
  size?: SliderItemSize
  style?: StyleProp<ViewStyle>
  /** Web tab stop: 0 for the slider's first slide, -1 for every other slide. */
  tabIndex?: -1 | 0
  testID?: string
  /** Переопределяет цвет подписи карточки (например, цвет палитры страницы). */
  textColor?: string
  /** Заголовок карточки. */
  title?: string
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

export interface SliderItemsElement<D extends object> {
  artwork: null | string | undefined
  /** Нода вместо обложки (иконка и т.п.); при наличии обложка не рендерится. */
  artworkIcon?: ReactNode
  /** BlurHash обложки: заглушка, пока картинка грузится. */
  blurhash?: null | string
  data: D
  /** Описание плейлиста: рендерится на карточке при включённом `isDescriptionTitleOnSlideLarge`. */
  description?: string
  /** Высота оригинала: аспект декодирования заглушки. */
  imageHeight?: null | number
  /** Ширина оригинала: аспект декодирования заглушки. */
  imageWidth?: null | number
  /** Заголовок карточки. */
  title?: string
}
