import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { useDebounce } from '../../../lib/hooks/useDebounce'
import { glideToFocusColumn } from './sliderFocusGlide'
import {
  type GetColumnScrollTarget,
  type GlideToOffset,
  type SliderScroll,
  type SliderScrollEvent,
} from './sliderScroll.types'
import { useSliderScrollNode } from './useSliderScrollNode'
import { getGlideDurationMs, type ScrollGlide, startScrollGlide } from './webScrollGlide'
import { findNearestOffset } from './webSliderFling'
import { attachSliderTouch } from './webSliderTouch'

const SNAP_DELAY_MS = 160

const SNAP_EPSILON_PX = 1

const noop = () => {}

const neverGlides: GlideToOffset = () => false

// Web-only: `touch-action: pan-y` убирает лишь нативный горизонтальный пан —
// владельца жеста решает JS-лок по наклону в webSliderTouch (слоп 8px):
// горизонталь ведёт драг 1:1 и флинг до снапа, вертикаль — страница.
export const useWebSliderScroll = (
  snapOffsets: number[],
  maxTravelPx: number,
  getColumnScrollTarget: GetColumnScrollTarget,
): SliderScroll => {
  const offsetsRef = useRef(snapOffsets)
  const maxTravelRef = useRef(maxTravelPx)
  const columnTargetRef = useRef(getColumnScrollTarget)
  const scrollXRef = useRef(0)
  const glideRef = useRef<null | ScrollGlide>(null)
  const { node, nodeRef, scrollRef } = useSliderScrollNode()

  useEffect(() => {
    offsetsRef.current = snapOffsets
  }, [snapOffsets])

  useEffect(() => {
    maxTravelRef.current = maxTravelPx
  }, [maxTravelPx])

  useEffect(() => {
    columnTargetRef.current = getColumnScrollTarget
  }, [getColumnScrollTarget])

  const cancelGlide = useCallback(() => {
    glideRef.current?.cancel()
    glideRef.current = null
  }, [])

  const glideTo = useCallback(
    (from: number, to: number) => {
      const targetNode = nodeRef.current
      if (!targetNode) return
      glideRef.current?.cancel()
      glideRef.current = startScrollGlide({
        durationMs: getGlideDurationMs(to - from),
        from,
        node: targetNode,
        to,
      })
    },
    [nodeRef],
  )

  // Reads refs only, so the debounced action keeps a stable identity.
  const snapQuietly = useDebounce(
    () => {
      const nearest = findNearestOffset(scrollXRef.current, offsetsRef.current)
      if (nearest === null) return
      if (Math.abs(nearest - scrollXRef.current) <= SNAP_EPSILON_PX) return
      if (!nodeRef.current) return
      glideTo(nodeRef.current.scrollLeft, nearest)
    },
    SNAP_DELAY_MS,
    [glideTo],
  )

  // A slide gaining focus glides the row to the column's centre target, so
  // focus roving and the debounced quiet snap never drive the offset at the
  // same time. The leading columns share offset 0, so their focus is a no-op.
  const glideToOffset = useCallback(
    (columnIndex: number): boolean =>
      glideToFocusColumn(
        {
          cancelPendingSnap: snapQuietly.clear,
          getColumnScrollTarget: columnTargetRef.current,
          glideTo,
          nodeRef,
        },
        columnIndex,
      ),
    [glideTo, nodeRef, snapQuietly],
  )

  useEffect(() => {
    if (Platform.OS !== 'web' || !node) return
    return attachSliderTouch(node, {
      cancelGlide,
      cancelPendingSnap: snapQuietly.clear,
      getMaxTravelPx: () => maxTravelRef.current,
      getOffsets: () => offsetsRef.current,
      glideTo,
    })
  }, [cancelGlide, glideTo, node, snapQuietly])

  const onScroll = useCallback(
    (event: SliderScrollEvent) => {
      scrollXRef.current = event.nativeEvent.contentOffset.x
      snapQuietly()
    },
    [snapQuietly],
  )

  // Native FlatList owns snapping (snapToOffsets); the JS physics is web-only.
  if (Platform.OS !== 'web')
    return { glideToOffset: neverGlides, onScroll: undefined, scrollRef: noop }

  return { glideToOffset, onScroll, scrollRef }
}
