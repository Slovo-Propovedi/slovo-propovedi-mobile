import { type RefObject, useCallback, useMemo, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type MorphRect } from '../lib/getMorphPoses'
import { measureMorphSlots } from '../lib/measureMorphSlots'

/** Ref plus layout hook a slot placeholder spreads onto its trailing View. */
export interface MorphSlotProps {
  onLayout: () => void
  ref: RefObject<null | ViewInstance>
}

const EMPTY_RECT: MorphRect = { left: 0, size: 0, top: 0 }

/**
 * Owns the two slot refs and their measured geometry for the morph. Measuring
 * itself lives in a plain module function (`measureMorphSlots`); both views
 * report their layout here, and the shared artwork layer reads the rects.
 * @param travelY - Shared vertical distance between the two slots.
 * @param isSettledLayoutRef - Whether the middle area holds its settled
 *   fullscreen layout; transient expanding-sheet layouts are not measurable.
 */
export const useMorphSlots = (
  travelY: SharedValue<number>,
  isSettledLayoutRef?: RefObject<boolean>,
) => {
  const containerRef = useRef<null | ViewInstance>(null)
  const coverRef = useRef<null | ViewInstance>(null)
  const listRef = useRef<null | ViewInstance>(null)
  const originRef = useRef({ x: 0, y: 0 })
  const coverRect = useSharedValue<MorphRect>(EMPTY_RECT)
  const listRect = useSharedValue<MorphRect>(EMPTY_RECT)

  const measure = useCallback(() => {
    if (isSettledLayoutRef && !isSettledLayoutRef.current) return
    measureMorphSlots({ containerRef, coverRect, coverRef, listRect, listRef, originRef, travelY })
  }, [coverRect, isSettledLayoutRef, listRect, travelY])

  const containerProps = useMemo(() => ({ onLayout: measure, ref: containerRef }), [measure])
  const coverSlotProps = useMemo(() => ({ onLayout: measure, ref: coverRef }), [measure])
  const listSlotProps = useMemo(() => ({ onLayout: measure, ref: listRef }), [measure])

  return { containerProps, coverRect, coverSlotProps, listRect, listSlotProps }
}
