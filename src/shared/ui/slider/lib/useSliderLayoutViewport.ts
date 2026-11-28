import { useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import { getSliderLayoutViewport } from '../slider-layout.lib'
import { useSliderLayoutBase } from './useSliderLayoutBase'

/**
 * Viewport the slider cards are sized from.
 *
 * The basis is the window's short side (`useSliderLayoutBase`), capped at
 * `MAX_SLIDER_LAYOUT_BASIS` — uniformly on every platform, web included, so a
 * short web window follows its short side instead of the live width. A
 * rotation therefore cannot resize the cards in a second commit after the
 * native relayout: the basis is invariant by construction. The measured width
 * is only an upper clamp for an embedded, narrower list.
 */
export const useSliderLayoutViewport = () => {
  const baseWidth = useSliderLayoutBase()
  const [measuredWidth, setMeasuredWidth] = useState<number>()
  const layoutViewport = getSliderLayoutViewport(baseWidth, measuredWidth)
  const onMeasuredWidthChange = (event: LayoutChangeEvent) =>
    setMeasuredWidth(event.nativeEvent.layout.width)

  return { layoutViewport, measuredWidth, onMeasuredWidthChange }
}
