import { type SharedValue } from 'react-native-reanimated'
import { type MarqueeCycle, publishMarqueePhase } from './marquee-cycle'
import { getMarqueeFrameStep } from './marquee-frame-step'

// Upper bound on a single frame delta: a resumed/backgrounded app reports a
// multi-second `timeSincePreviousFrame` that would otherwise teleport the row.
const MAX_FRAME_DELTA_MS = 100

interface MarqueeFrameApplyParams {
  clockPaused: SharedValue<boolean>
  containerWidth: SharedValue<number>
  cycleElapsed: SharedValue<number>
  /** Frame delta in ms (`FrameInfo.timeSincePreviousFrame`, possibly null). */
  delta: null | number
  /** The leader this row follows, if any. Its overflow parks this row's own clock. */
  followCycle?: MarqueeCycle
  marqueeArmed: SharedValue<boolean>
  needsMarquee: SharedValue<boolean>
  /** Publishes this row's scroll phase and overflow flag (leader only). */
  publishCycle?: MarqueeCycle
  textWidth: SharedValue<number>
  translateX: SharedValue<number>
}

/**
 * One marquee frame: the pure step math applied to the row's shared values.
 * Split out of `useMarqueeFrameClock` to keep that hook within the line budget.
 *
 * A follower rides the leader's published phase while the leader overflows; its
 * own clock stays parked so the pair restarts together. Once the leader is
 * genuinely static (it fits its box) the follower's own cycle takes over — a
 * subtitle that overflows the landed pose must still scroll even when the title
 * does not.
 * @param params - The row's clock shared values and the frame delta.
 */
export const applyMarqueeFrame = (params: MarqueeFrameApplyParams) => {
  'worklet'
  if (params.followCycle?.leaderOverflows.value) {
    params.translateX.value = 0
    params.cycleElapsed.value = 0
    return
  }
  if (!params.needsMarquee.value || !params.marqueeArmed.value || params.clockPaused.value) return

  const step = getMarqueeFrameStep({
    containerWidth: params.containerWidth.value,
    cycleElapsed: params.cycleElapsed.value,
    delta: Math.min(params.delta ?? 0, MAX_FRAME_DELTA_MS),
    partnerLoopDistance: params.publishCycle?.partnerLoopDistance.value ?? 0,
    textWidth: params.textWidth.value,
  })

  if (!step) {
    params.translateX.value = 0
    return
  }

  params.translateX.value = step.translateX
  params.cycleElapsed.value = step.cycleElapsed
  // The pause → scroll transition is the cycle start followers subscribe to.
  publishMarqueePhase(
    params.publishCycle,
    step.scrollElapsed,
    step.scrollMs,
    step.msPerPx,
    step.started,
  )
}
