/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutated in reset effects */
import { useEffect } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { type MarqueeCycle, resetMarqueeCycle } from './marquee-cycle'

interface MarqueeClockLifecycleParams {
  autoStart: boolean
  clockPaused: SharedValue<boolean>
  cycleElapsed: SharedValue<number>
  /** The frame-callback registration activated while the row overflows. */
  frameCallback: { setActive: (active: boolean) => void }
  marqueeArmed: SharedValue<boolean>
  /** JS-confirmed own overflow (see `useMarqueeFrameClock`). */
  needsRepeat: boolean
  /** Publishes this row's overflow flag for followers (leader only). */
  publishCycle?: MarqueeCycle
  startX: SharedValue<number>
  text: string
  translateX: SharedValue<number>
}

/**
 * JS-side lifecycle of the marquee clock, split out of `useMarqueeFrameClock`
 * to keep that hook within the line budget: activation follows JS overflow, the
 * leader's overflow flag reaches followers, and a text change restarts the
 * phase.
 * @param params - Clock shared values and the JS overflow state.
 * @param params.autoStart - Whether the row arms its loop without a drag.
 * @param params.clockPaused - Worklet-readable pause flag.
 * @param params.cycleElapsed - Milliseconds into the current cycle.
 * @param params.frameCallback - Registration activated while the row overflows.
 * @param params.marqueeArmed - Whether the drag gate (or autoStart) is open.
 * @param params.needsRepeat - JS-confirmed own overflow.
 * @param params.publishCycle - Cycle this row publishes for followers, if any.
 * @param params.startX - Pan start offset, reset on a text change.
 * @param params.text - Current line, resetting the phase when it changes.
 * @param params.translateX - Current scroll offset, reset on a text change.
 */
export const useMarqueeClockLifecycle = ({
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
}: MarqueeClockLifecycleParams) => {
  // Only overflowing rows activate the frame callback, so a fitting title keeps
  // the clock fully stopped. Drag pauses flip `clockPaused` on the UI thread
  // instead, avoiding a worklet -> JS hop per gesture.
  useEffect(() => {
    frameCallback.setActive(needsRepeat)
    // Followers need to tell a static (fitting) leader from one paused between
    // cycles: the published phase is 0 in both cases, so the overflow flag is
    // the only signal that the leader still owns the rhythm.
    if (publishCycle) publishCycle.leaderOverflows.value = needsRepeat
    // A row that stops overflowing publishes no phase: followers return to rest
    // instead of freezing mid-pass at the leader's last offset.
    if (!needsRepeat) resetMarqueeCycle(publishCycle)
    return () => frameCallback.setActive(false)
  }, [frameCallback, needsRepeat, publishCycle])

  useEffect(() => {
    translateX.value = 0
    startX.value = 0
    marqueeArmed.value = autoStart
    cycleElapsed.value = 0
    clockPaused.value = !autoStart
    resetMarqueeCycle(publishCycle)
  }, [autoStart, clockPaused, cycleElapsed, marqueeArmed, publishCycle, startX, text, translateX])
}
