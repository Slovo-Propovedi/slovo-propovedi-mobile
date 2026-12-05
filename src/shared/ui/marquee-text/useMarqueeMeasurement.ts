/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutated in layout handlers and worklets */
import { useCallback, useEffect, useRef, useState } from 'react'
import { type LayoutChangeEvent, Platform } from 'react-native'
import {
  type ReanimatedEvent,
  useAnimatedReaction,
  useDerivedValue,
  useEvent,
  useSharedValue,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { shouldMarquee } from './marquee-utils'
import { useMarqueeMeasurerRetry } from './useMarqueeMeasurerRetry'

export const useMarqueeMeasurement = (text: string) => {
  const isWeb = Platform.OS === 'web'
  const [needsRepeat, setNeedsRepeat] = useState(false)
  // The attempt is tied to its text so a new title derives attempt 0 without
  // resetting state from an effect.
  const [attemptState, setAttemptState] = useState({ count: 0, text })
  const measuredRef = useRef(false)

  const containerWidth = useSharedValue(0)
  const textWidth = useSharedValue(0)
  const maxOffset = useDerivedValue(() => Math.max(0, textWidth.value - containerWidth.value))
  const needsMarquee = useDerivedValue(() => shouldMarquee(maxOffset.value))

  const applyNeedsRepeat = useCallback((containerW: number, textW: number) => {
    setNeedsRepeat(containerW > 0 && textW > 0 && shouldMarquee(Math.max(0, textW - containerW)))
  }, [])

  // The pill width animates on the UI thread while `onLayout` reaches JS late on
  // a busy device. Updating the shared value inside the worklet keeps the
  // overflow geometry (and the duplicate-copy gate) in step with the animation.
  const handleWorkletLayout = useEvent((event: ReanimatedEvent<LayoutChangeEvent>) => {
    'worklet'
    const width = event.layout.width
    containerWidth.value = width
    scheduleOnRN(applyNeedsRepeat, width, textWidth.value)
  })

  const applyTextWidth = useCallback(
    (width: number) => {
      textWidth.value = width
      if (width > 0) measuredRef.current = true
      applyNeedsRepeat(containerWidth.value, width)
    },
    [applyNeedsRepeat, containerWidth, textWidth],
  )

  // A JS write to `textWidth` reaches the UI runtime asynchronously, so a
  // container event handled in between reads 0 and latches `needsRepeat` false
  // with nothing left to re-evaluate until the next container layout. Re-run the
  // JS evaluation from the UI thread once the width is visible there: both reads
  // then come from the same runtime (the same mirroring `useMarqueePartnerLoop`
  // uses for its JS-written width channel).
  useAnimatedReaction(
    () => textWidth.value,
    (width, previousWidth) => {
      if (width <= 0 || width === previousWidth) return
      scheduleOnRN(applyNeedsRepeat, containerWidth.value, width)
    },
    [applyNeedsRepeat],
  )

  // Plain-JS fallback for the same box: some OEM builds (Xiaomi/Android 15
  // confirmed) never dispatch the Reanimated worklet onLayout above, so a plain
  // View probe measures the container through the standard RN pipeline. Both
  // paths may report; they set the same shared value.
  //
  // The delivered width must drive the evaluation: on native a JS write reaches
  // the shared value asynchronously (`setAsync`) while a JS read syncs the UI
  // runtime's value (`getSync`), so reading `containerWidth.value` right after
  // assigning it still reports the PREVIOUS box — a shrinking pill would latch
  // `needsRepeat` from the wider box it just left and a barely-overflowing line
  // would silently stay static.
  const handleContainerFallbackLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const width = event.nativeEvent.layout.width
      containerWidth.value = width
      applyNeedsRepeat(width, textWidth.value)
    },
    [applyNeedsRepeat, containerWidth, textWidth],
  )

  // Web has no worklets: the plain handler runs on the JS thread synchronously.
  const handleContainerLayout = isWeb ? handleContainerFallbackLayout : handleWorkletLayout

  // A new title starts a fresh measurement episode: one busted title must not
  // disable marquee for every later one.
  useEffect(() => {
    measuredRef.current = false
  }, [text])

  const measurerAttempt = attemptState.text === text ? attemptState.count : 0

  // A measurement can land between scheduling a retry and its timer firing, so
  // the callback re-checks the latch before spending another attempt.
  const retryMeasurer = useCallback(() => {
    if (measuredRef.current) return
    setAttemptState(current =>
      current.text === text ? { count: current.count + 1, text } : { count: 1, text },
    )
  }, [text])

  useMarqueeMeasurerRetry({
    attempt: measurerAttempt,
    isWeb,
    measuredRef,
    onRetry: retryMeasurer,
    text,
  })

  return {
    applyTextWidth,
    containerWidth,
    handleContainerFallbackLayout,
    handleContainerLayout,
    maxOffset,
    measurerAttempt,
    needsMarquee,
    needsRepeat,
    textWidth,
  }
}
