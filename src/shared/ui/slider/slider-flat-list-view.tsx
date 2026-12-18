import { FlatList, type LayoutChangeEvent, type ListRenderItem, Platform } from 'react-native'
import { type SliderScrollEvent } from './lib/sliderScroll.types'
import { SLIDER_REST_INSET } from './slider-layout.lib'
import { sliderScrollHostStyle } from './slider.styles'

interface SliderFlatListViewProps<Column> {
  columns: Column[]
  getColumnWidth: (index: number) => number
  isNativeFocusScrollDisabled: boolean
  layoutViewport: number
  onLayout: (event: LayoutChangeEvent) => void
  onScroll?: (event: SliderScrollEvent) => void
  renderItem: ListRenderItem<Column>
  scrollRef: (instance: unknown) => void
  snapOffsets: number[]
  stride: number
}

export const SliderFlatListView = <Column,>({
  columns,
  getColumnWidth,
  isNativeFocusScrollDisabled,
  layoutViewport,
  onLayout,
  onScroll,
  renderItem,
  scrollRef,
  snapOffsets,
  stride,
}: SliderFlatListViewProps<Column>) => (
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
    onLayout={onLayout}
    decelerationRate='fast'
    snapToOffsets={snapOffsets}
    showsHorizontalScrollIndicator={false}
    keyExtractor={(_, index) => String(index)}
    initialNumToRender={Math.ceil(layoutViewport / stride) + 1}
    contentContainerStyle={{ paddingHorizontal: SLIDER_REST_INSET }}
    {...(onScroll === undefined ? {} : { onScroll, scrollEventThrottle: 16 })}
    renderItem={renderItem}
    getItemLayout={(_, index) => ({
      index,
      length: getColumnWidth(index),
      offset: SLIDER_REST_INSET + stride * index,
    })}
  />
)
