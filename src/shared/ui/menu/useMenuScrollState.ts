/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutated from scroll callbacks */
import { useCallback, useMemo, useRef, useState } from 'react'
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { type MenuScrollValues } from './menuScrollGate'

export interface MenuScrollState extends MenuScrollValues {
  handleContentSizeChange: (width: number, height: number) => void
  handleLayout: (event: LayoutChangeEvent) => void
  handleScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void
  scrollable: boolean
}

/**
 * Live inner-scroll state of one menu: the ScrollView reports its layout,
 * content size and offset here, so the kernel knows whether the menu really
 * scrolls (`scrollMax > 0`) and where the scroll sits relative to its edges.
 * The pan gate reads `scrollY`/`scrollMax` on the UI thread; `scrollable`
 * selects the edge-gated pan (native) or the wheel edge gate and pointer glow
 * (web). Stays non-scrollable until content actually overflows.
 * @returns Scroll shared values, overflow flag and ScrollView callbacks.
 */
export const useMenuScrollState = (): MenuScrollState => {
  const scrollY = useSharedValue(0)
  const scrollMax = useSharedValue(0)
  const metricsRef = useRef({ content: 0, layout: 0 })
  const [scrollable, setScrollable] = useState(false)

  const syncScrollMax = useCallback(() => {
    const { content, layout } = metricsRef.current
    const next = Math.max(0, content - layout)
    scrollMax.value = next
    const overflows = next > 0
    setScrollable(previous => (previous === overflows ? previous : overflows))
  }, [scrollMax])

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      metricsRef.current.layout = event.nativeEvent.layout.height
      syncScrollMax()
    },
    [syncScrollMax],
  )

  const handleContentSizeChange = useCallback(
    (_width: number, height: number) => {
      metricsRef.current.content = height
      syncScrollMax()
    },
    [syncScrollMax],
  )

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent
      scrollY.value = contentOffset.y
      const contentHeight = contentSize?.height
      const layoutHeight = layoutMeasurement?.height
      if (typeof contentHeight !== 'number' || typeof layoutHeight !== 'number') return
      metricsRef.current.content = contentHeight
      metricsRef.current.layout = layoutHeight
      syncScrollMax()
    },
    [scrollY, syncScrollMax],
  )

  return useMemo(
    () => ({
      handleContentSizeChange,
      handleLayout,
      handleScroll,
      scrollable,
      scrollMax,
      scrollY,
    }),
    [handleContentSizeChange, handleLayout, handleScroll, scrollable, scrollMax, scrollY],
  )
}
