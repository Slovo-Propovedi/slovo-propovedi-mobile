/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutated in frame worklets */
import { useCallback } from 'react'
import {
  type FrameInfo,
  type SharedValue,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated'
import { applyMarqueeFrame } from './apply-marquee-frame'
import { type MarqueeCycle, resetMarqueeCycle } from './marquee-cycle'
import { useMarqueeClockLifecycle } from './useMarqueeClockLifecycle'

interface MarqueeFrameClockParams {
  autoStart: boolean
  containerWidth: SharedValue<number>
  /** The leader this row follows, if any. Its overflow parks this row's own clock. */
  followCycle?: MarqueeCycle
  marqueeArmed: SharedValue<boolean>
  needsMarquee: SharedValue<boolean>
  /** JS-confirmed own overflow: only overflowing rows activate the frame callback. */
  needsRepeat: boolean
  /** Publishes this row's scroll phase for synced followers (mini-player subtitle). */
  publishCycle?: MarqueeCycle
  startX: SharedValue<number>
  text: string
  textWidth: SharedValue<number>
  translateX: SharedValue<number>
}

// Deterministic frame clock for the marquee loop. Instead of chaining Reanimated
// animations (delay → timing → zero-duration tail → repeat), which makes Android
// re-schedule at every sequence boundary and stutter, one `useFrameCallback`
// advances a single phase value per frame. JS-side lifecycle (`needsRepeat`)
// activates the callback only for overflowing rows; worklet-side `clockPaused`
// freezes the phase during scrubs and while the drag gate is off.
export const useMarqueeFrameClock = ({
  autoStart,
  containerWidth,
  followCycle,
  marqueeArmed,
  needsMarquee,
  needsRepeat,
  publishCycle,
  startX,
  text,
  textWidth,
  translateX,
}: MarqueeFrameClockParams) => {
  // Milliseconds into the current cycle (pause phase + scroll phase).
  const cycleElapsed = useSharedValue(0)
  // Worklet-readable pause flag: the clock keeps ticking while the callback is
  // active, but this freezes the phase during scrubs and while the gate is off.
  const clockPaused = useSharedValue(!autoStart)

  // `publishCycle` is stable for the component lifetime (a `useMarqueeCycle`
  // holder), so the worklet keeps its identity across re-renders — the frame
  // callback is not re-registered on audio-position ticks (~2/s).
  const handleFrame = useCallback(
    (frameInfo: FrameInfo) => {
      'worklet'
      applyMarqueeFrame({
        clockPaused,
        containerWidth,
        cycleElapsed,
        delta: frameInfo.timeSincePreviousFrame,
        followCycle,
        marqueeArmed,
        needsMarquee,
        publishCycle,
        textWidth,
        translateX,
      })
    },
    [
      clockPaused,
      containerWidth,
      cycleElapsed,
      followCycle,
      marqueeArmed,
      needsMarquee,
      publishCycle,
      textWidth,
      translateX,
    ],
  )

  const frameCallback = useFrameCallback(handleFrame, false)

  useMarqueeClockLifecycle({
    autoStart,
    clockPaused,
    cycleElapsed,
    frameCallback,
    marqueeArmed,
    needsRepeat,
    publishCycle,
    startX,
    text,
    translateX,
  })

  // Stable identity (reads shared values only): lets `marquee-text.tsx`
  // memoize the pan gesture once per instance instead of rebuilding it.
  const startIdleMarquee = useCallback(() => {
    'worklet'
    if (!needsMarquee.value || !marqueeArmed.value) {
      // Keep the clock paused: a fitting or still-gated row stays static. Reset
      // any offset left over from a previous cycle or a scrub.
      clockPaused.value = true
      translateX.value = 0
      resetMarqueeCycle(publishCycle)
      return
    }
    cycleElapsed.value = 0
    translateX.value = 0
    clockPaused.value = false
  }, [clockPaused, cycleElapsed, marqueeArmed, needsMarquee, publishCycle, translateX])

  return { clockPaused, frameCallback, startIdleMarquee }
}
