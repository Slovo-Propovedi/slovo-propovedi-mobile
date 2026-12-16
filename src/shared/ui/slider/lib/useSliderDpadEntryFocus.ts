import { useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from '../../../lib/tv/isDpadNavigationPlatform'
import { requestNativeFocus } from '../../../lib/tv/requestNativeFocus'
import { type SliderItemRefGetter } from './sliderFocus.types'
import { type SliderScrollEvent } from './sliderScroll.types'

const SCROLLED_EPSILON_PX = 0.5

const isViewInstance = (node: null | unknown): node is ViewInstance =>
  typeof node === 'object' && node !== null

export interface SliderDpadEntryFocus {
  /** Stable per-slide native ref callbacks (virtualized cells come and go). */
  getEntryRef: SliderItemRefGetter
  /** Slide lost focus: clear the in-row flag unless another slide takes it next. */
  handleBlur: () => void
  /** Slide gained focus: redirect an out-of-row entry to the per-slider ordinal. */
  handleFocus: (globalIndex: number, acceptFocus: () => void) => void
  /** Tracks the row's horizontal scroll offset (0 = unscrolled entry resets). */
  handleScroll: (event: SliderScrollEvent) => void
}

/**
 * Android D-pad entry rule of one horizontal slider row. Entering the row from
 * outside always lands on a deterministic slide: the first slide (ordinal 0)
 * while the row is unscrolled (clearing any stored ordinal), or the last
 * focused slide while the row was scrolled, so the restored focus matches the
 * scroll position. Movement between the row's own slides is untouched.
 * @param itemCount - Number of slides in this row.
 * @returns The row's entry-focus callbacks, or undefined off D-pad platforms.
 */
export const useSliderDpadEntryFocus = (itemCount: number): SliderDpadEntryFocus | undefined => {
  const enabled = isDpadNavigationPlatform()
  const nodesRef = useRef(new Map<number, ViewInstance>())
  const refsRef = useRef(new Map<number, (instance: unknown) => void>())
  const scrollOffsetRef = useRef(0)
  const lastFocusedOrdinalRef = useRef<null | number>(null)
  const focusedInsideRef = useRef(false)
  const blurTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null)

  const getEntryRef = useCallback((globalIndex: number) => {
    const cached = refsRef.current.get(globalIndex)
    if (cached !== undefined) return cached

    const callback = (instance: unknown) => {
      if (instance === null) nodesRef.current.delete(globalIndex)
      else if (isViewInstance(instance)) nodesRef.current.set(globalIndex, instance)
    }
    refsRef.current.set(globalIndex, callback)

    return callback
  }, [])

  const handleFocus = useCallback(
    (globalIndex: number, acceptFocus: () => void) => {
      if (!enabled) {
        acceptFocus()
        return
      }
      if (blurTimerRef.current !== null) {
        clearTimeout(blurTimerRef.current)
        blurTimerRef.current = null
      }
      if (focusedInsideRef.current) {
        lastFocusedOrdinalRef.current = globalIndex
        acceptFocus()
        return
      }
      focusedInsideRef.current = true

      const stored = lastFocusedOrdinalRef.current
      const isScrolled = scrollOffsetRef.current > SCROLLED_EPSILON_PX
      const entryOrdinal = isScrolled && stored !== null && stored < itemCount ? stored : 0
      if (globalIndex !== entryOrdinal) {
        const targetNode = nodesRef.current.get(entryOrdinal)
        if (targetNode !== undefined) {
          requestNativeFocus(targetNode)
          return
        }
        // The stored slide is virtualized out: keep the focused one instead.
        lastFocusedOrdinalRef.current = globalIndex
        acceptFocus()
        return
      }
      lastFocusedOrdinalRef.current = entryOrdinal
      acceptFocus()
    },
    [enabled, itemCount],
  )

  const handleBlur = useCallback(() => {
    if (!enabled) return
    if (blurTimerRef.current !== null) clearTimeout(blurTimerRef.current)
    blurTimerRef.current = setTimeout(() => {
      blurTimerRef.current = null
      focusedInsideRef.current = false
    }, 0)
  }, [enabled])

  const handleScroll = useCallback(
    (event: SliderScrollEvent) => {
      if (!enabled) return
      scrollOffsetRef.current = event.nativeEvent.contentOffset.x
    },
    [enabled],
  )

  if (!enabled) return undefined

  return { getEntryRef, handleBlur, handleFocus, handleScroll }
}
