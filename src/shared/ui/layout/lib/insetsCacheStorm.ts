import { type EdgeInsets, type InsetsCache } from './insetsCachePersistence'

type Orientation = keyof InsetsCache

// The measured rotation storm lasts up to 468 ms: the relayout flips the frame
// first and the deliveries still repeat the previous orientation's insets meanwhile.
export const INSETS_SETTLE_MS = 500

interface HeldDelivery {
  insets: EdgeInsets
  orientation: Orientation
}

let lastRecordedOrientation: null | Orientation = null
let lastOrientationFlipAt: null | number = null
let heldDelivery: HeldDelivery | null = null
let heldTimer: null | ReturnType<typeof setTimeout> = null

/**
 * Tracks the orientation of a delivery's own frame; a change starts the settle
 * window.
 * @param orientation - Orientation of the delivery's own frame.
 */
export const noteDeliveryOrientation = (orientation: Orientation): void => {
  if (lastRecordedOrientation !== null && lastRecordedOrientation !== orientation)
    lastOrientationFlipAt = Date.now()

  lastRecordedOrientation = orientation
}

export const isRotationStorm = (): boolean =>
  lastOrientationFlipAt !== null && Date.now() - lastOrientationFlipAt < INSETS_SETTLE_MS

/**
 * Holds a delivery that differs from its slot until the settle window elapses,
 * then applies the latest held one. Dropping it would lose a real change (a
 * navigation-mode switch or an OS update seen in one orientation) until the
 * next cold start in that orientation.
 * @param insets - Delivery to defer.
 * @param orientation - Orientation of the delivery's own frame.
 * @param apply - Slot write of the insets cache for the held delivery.
 */
export const holdDelivery = (
  insets: EdgeInsets,
  orientation: Orientation,
  apply: (insets: EdgeInsets, orientation: Orientation) => void,
): void => {
  heldDelivery = { insets, orientation }

  if (heldTimer !== null) return

  const remainingMs = INSETS_SETTLE_MS - (Date.now() - (lastOrientationFlipAt ?? 0))
  heldTimer = setTimeout(() => {
    heldTimer = null
    const held = heldDelivery
    heldDelivery = null
    if (held) apply(held.insets, held.orientation)
  }, remainingMs)
}

/** Test isolation only: drops the flip state and any pending held delivery. */
export const resetInsetsStormForTests = (): void => {
  lastRecordedOrientation = null
  lastOrientationFlipAt = null
  heldDelivery = null
  if (heldTimer !== null) clearTimeout(heldTimer)
  heldTimer = null
}

/**
 * Drops a pending held delivery for one orientation: a trusted record for that
 * slot supersedes the older untrusted delivery still waiting for the settle
 * window, so it cannot land later and overwrite the trusted value.
 * @param orientation - Orientation whose held delivery is discarded.
 */
export const discardHeldDelivery = (orientation: Orientation): void => {
  if (heldDelivery?.orientation !== orientation) return

  heldDelivery = null
  if (heldTimer !== null) clearTimeout(heldTimer)
  heldTimer = null
}
