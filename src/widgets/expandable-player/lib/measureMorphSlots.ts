import { type RefObject } from 'react'
import { type ViewInstance } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type MorphRect } from './getMorphPoses'

/** Geometry targets the morph slot measurement writes into. */
interface MorphSlotTargets {
  containerRef: RefObject<null | ViewInstance>
  coverRect: SharedValue<MorphRect>
  coverRef: RefObject<null | ViewInstance>
  listRect: SharedValue<MorphRect>
  listRef: RefObject<null | ViewInstance>
  originRef: { current: { x: number; y: number } }
  travelY: SharedValue<number>
}

const isMeasured = (rect: MorphRect): boolean => rect.size > 0

const measureSlot = (
  node: null | ViewInstance,
  target: SharedValue<MorphRect>,
  origin: { x: number; y: number },
  onMeasured: () => void,
) => {
  if (!node || typeof node.measureInWindow !== 'function') return

  node.measureInWindow((x, y, width, height) => {
    if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return

    target.value = { left: x - origin.x, size: width, top: y - origin.y }
    onMeasured()
  })
}

/**
 * Measures both morph placeholders in the container's coordinate space.
 *
 * `onLayout` only gives parent-relative rects, and the two slots live in
 * different subtrees, so the container is measured in window space first and
 * both placeholders are rebased onto its origin. Invalid or missing
 * measurements are dropped, letting the layer keep using its static fallback
 * (never NaN, never a zero-size flash). Kept out of the hook so shared-value
 * writes stay in a plain module function.
 * @param targets - Refs, shared values and the shared origin box to write into.
 */
export const measureMorphSlots = (targets: MorphSlotTargets) => {
  const { containerRef, coverRect, coverRef, listRect, listRef, originRef, travelY } = targets
  const container = containerRef.current

  if (!container || typeof container.measureInWindow !== 'function') return

  const updateTravel = () => {
    if (!isMeasured(coverRect.value) || !isMeasured(listRect.value)) return

    travelY.value = Math.max(coverRect.value.top - listRect.value.top, 0)
  }

  container.measureInWindow((x, y, width, height) => {
    // The incoming sheet lays out in the mini pill's box while it expands: a
    // zero/short middle-area box cannot produce valid slot coordinates.
    if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return
    originRef.current = { x, y }
    measureSlot(coverRef.current, coverRect, originRef.current, updateTravel)
    measureSlot(listRef.current, listRect, originRef.current, updateTravel)
  })
}
