// Settled queue-morph progress at which the queue surface owns its clip band.
const QUEUE_SURFACE_SETTLED_PROGRESS = 1

/** Clip band of the persistent queue layers and the layer offset it implies. */
interface QueueClipWindow {
  /** Whether the queue viewport band currently clips the persistent layers. */
  active: boolean
  /** Bottom inset of the clip window inside the fullscreen container. */
  bottom: number
  /** Offset the persistent layer adds to its translateY to cancel `top`. */
  layerOffsetY: number
  /** Top inset of the clip window inside the fullscreen container. */
  top: number
}

interface QueueClipWindowInput {
  clipTop: number
  expandProgress: number
  fullScreenHeight: number
  isQueueSurface: boolean
  morphProgress: number
  pageHeight: number
  /** Wide layout: the sliding panel owns the queue, the clip never activates. */
  wide?: boolean
}

/**
 * Clip window of the persistent queue layers. The queue viewport band is only
 * active at settled queue rest: during the queue-open/close flight the layers
 * travel between the fullscreen slots (outside the queue viewport) and the
 * compact row, so clipping them mid-flight would cut the title, favorites and
 * cover away at the band edge. The clip is driven by the animated morph and
 * expand progress (not by the React settle flags), so it turns off on the first
 * close frame and on again only when the open flight lands.
 *
 * `layerOffsetY` is the exact inverse of `top`: the layer's animated pose adds
 * it while the wrapper's box moves by `top`, so the net window position never
 * shifts when the clip turns on or off (no split between React layout and the
 * animated clip style).
 * Worklet-safe: called directly by the clip and pose animated styles.
 * @param input - Queue surface flag, clip edge, window/page heights and progress.
 */
export const getQueueClipWindow = (input: QueueClipWindowInput): QueueClipWindow => {
  'worklet'
  const isSettledQueue =
    input.wide !== true &&
    input.isQueueSurface &&
    input.morphProgress >= QUEUE_SURFACE_SETTLED_PROGRESS &&
    input.expandProgress >= QUEUE_SURFACE_SETTLED_PROGRESS
  if (!isSettledQueue)
    return {
      active: false,
      bottom: 0,
      layerOffsetY: 0,
      top: 0,
    }

  return {
    active: true,
    bottom: input.fullScreenHeight - input.clipTop - Math.max(input.pageHeight, 0),
    layerOffsetY: -input.clipTop,
    top: input.clipTop,
  }
}
