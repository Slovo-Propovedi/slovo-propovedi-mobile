import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { useDebounce } from '../../../lib/hooks/useDebounce'
import {
  type GlideByStep,
  type ScrollableSlider,
  type SliderScroll,
  type SliderScrollEvent,
} from './sliderScroll.types'
import { getGlideDurationMs, type ScrollGlide, startScrollGlide } from './webScrollGlide'
import { findNearestOffset, findStepOffset, type SliderStepDirection } from './webSliderFling'
import { attachSliderTouch } from './webSliderTouch'

const SNAP_DELAY_MS = 160

const SNAP_EPSILON_PX = 1

const noop = () => {}

const neverGlides: GlideByStep = () => false

const isScrollableSlider = (instance: unknown): instance is ScrollableSlider =>
  typeof instance === 'object' && instance !== null && 'getScrollableNode' in instance

const resolveNode = (instance: null | ScrollableSlider): HTMLElement | null =>
  instance?.getScrollableNode?.() ?? null

// Web-only: `touch-action: pan-y` убирает лишь нативный горизонтальный пан —
// владельца жеста решает JS-лок по наклону в webSliderTouch (слоп 8px):
// горизонталь ведёт драг 1:1 и флинг до снапа, вертикаль — страница.
export const useWebSliderScroll = (snapOffsets: number[], maxTravelPx: number): SliderScroll => {
  const offsetsRef = useRef(snapOffsets)
  const maxTravelRef = useRef(maxTravelPx)
  const scrollXRef = useRef(0)
  const nodeRef = useRef<HTMLElement | null>(null)
  const glideRef = useRef<null | ScrollGlide>(null)
  const [node, setNode] = useState<HTMLElement | null>(null)

  useEffect(() => {
    offsetsRef.current = snapOffsets
  }, [snapOffsets])

  useEffect(() => {
    maxTravelRef.current = maxTravelPx
  }, [maxTravelPx])

  const cancelGlide = useCallback(() => {
    glideRef.current?.cancel()
    glideRef.current = null
  }, [])

  const glideTo = useCallback((from: number, to: number) => {
    const targetNode = nodeRef.current
    if (!targetNode) return
    glideRef.current?.cancel()
    glideRef.current = startScrollGlide({
      durationMs: getGlideDurationMs(to - from),
      from,
      node: targetNode,
      to,
    })
  }, [])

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

  // One arrow-key step rides the same glide as a finger fling, so a key press
  // and the debounced quiet snap never drive the offset at the same time.
  const glideByStep = useCallback(
    (direction: SliderStepDirection): boolean => {
      const targetNode = nodeRef.current
      if (!targetNode) return false
      const target = findStepOffset(targetNode.scrollLeft, offsetsRef.current, direction)
      if (target === null) return false
      snapQuietly.clear()
      glideTo(targetNode.scrollLeft, target)

      return true
    },
    [glideTo, snapQuietly],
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

  const scrollRef = useCallback((instance: unknown) => {
    const resolved = resolveNode(isScrollableSlider(instance) ? instance : null)
    nodeRef.current = resolved
    setNode(resolved)
  }, [])

  const onScroll = useCallback(
    (event: SliderScrollEvent) => {
      scrollXRef.current = event.nativeEvent.contentOffset.x
      snapQuietly()
    },
    [snapQuietly],
  )

  // Native FlatList owns snapping (snapToOffsets); the JS physics is web-only.
  if (Platform.OS !== 'web')
    return { glideByStep: neverGlides, onScroll: undefined, scrollRef: noop }

  return { glideByStep, onScroll, scrollRef }
}
