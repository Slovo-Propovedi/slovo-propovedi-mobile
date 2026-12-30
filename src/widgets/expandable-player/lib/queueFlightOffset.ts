import { getListEnterPose } from './getMorphPoses'
import { getQueueMorphWindowProgress } from './queueMorphPose'
import { getWideQueueLayerShiftX } from './wideFullscreenPlayerLayout'

/**
 * Composite queue-context flight offset: THE one source for every queue term
 * (pager column travel, list scroll, morph window weight, expand attenuation
 * and the band enter pose). Persistent queue layers, the band backdrop copy
 * and the queue content enter style all consume this object, so adding a new
 * queue term happens here once and every consumer stays pixel-locked.
 */
export interface QueueFlightOffset {
  /** Vertical offset of the queue content layers: `(pagerY − scrollY)·q·p`. */
  contentY: number
  /** Band enter fade opacity derived from `morphQ`. */
  enterOpacity: number
  /** Band enter translateY (positive down) derived from `morphQ`. */
  enterY: number
  /** History-page column travel in dp relative to its rest: `(progress − 1)·height`. */
  historyPagerY: number
  /** Queue-page column travel in dp relative to its rest: `progress · height`. */
  pagerY: number
  /** Raw live list offset carried through for sticky slices. */
  scrollY: number
  /** Horizontal shift of the wide persistent layers; zero on the narrow layout. */
  shiftX: number
  /** Queue pose blend weight: `windowProgress(morphQ)·clamp(expandP)`. */
  weight: number
}

/** Inputs of the shared queue-context flight offset chain. */
export interface QueueFlightOffsetInput {
  /** Expand/collapse progress (0 = mini pill, 1 = fullscreen); defaults to 1. */
  expandP?: number
  /** Queue morph progress (0 = cover, 1 = list). */
  morphQ: number
  /** Measured pager page height in dp; defaults to 0. */
  pageHeight?: number
  /** Queue pager progress (0 = queue page, 1 = history page); defaults to 0. */
  pagerProgress?: number
  /** Width of the wide queue panel in dp; defaults to 0. */
  panelWidth?: number
  reducedMotion?: boolean
  /** Live queue list offset; defaults to 0. */
  scrollY?: number
  /** Wide layout: the sliding panel shifts the layers, narrow queue terms are skipped. */
  wide?: boolean
}

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Derives the composite queue-context offset from one input snapshot.
 * Worklet-safe: consumed directly by every queue flight worklet.
 * @param input - Queue morph, expand, scroll, pager and reduced-motion inputs.
 */
export const getQueueFlightOffset = (input: QueueFlightOffsetInput): QueueFlightOffset => {
  'worklet'
  const q = clamp01(input.morphQ)
  const p = clamp01(input.expandP ?? 1)
  const pageHeight = Math.max(input.pageHeight ?? 0, 0)
  const pagerProgress = clamp01(input.pagerProgress ?? 0)
  const pagerY = pagerProgress * pageHeight
  const scrollY = input.scrollY ?? 0
  const wide = input.wide === true
  const enter = wide
    ? { opacity: 1, translateY: 0 }
    : getListEnterPose(input.morphQ, input.reducedMotion ?? false)

  return {
    contentY: wide ? 0 : (pagerY - scrollY) * q * p,
    enterOpacity: enter.opacity,
    enterY: enter.translateY,
    historyPagerY: (pagerProgress - 1) * pageHeight,
    pagerY,
    scrollY,
    shiftX: getWideQueueLayerShiftX(input.morphQ, input.panelWidth ?? 0, wide),
    weight: wide ? 0 : getQueueMorphWindowProgress(q) * p,
  }
}
