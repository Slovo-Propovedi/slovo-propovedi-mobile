/**
 * Window size in dp as measured by the native inset-sync view at its dispatch
 * frame. A stable object reference makes it a valid external-store snapshot.
 */
export interface WindowFrame {
  height: number
  width: number
}

// The native inset-sync view reads its own frame synchronously at the
// `WindowInsets` dispatch and ships it with the trusted device event, so a
// rotation has a real frame long before `useWindowDimensions` flips. It stays
// `null` until the first trusted delivery (and on iOS/web, where the bridge is
// absent), so consumers fall back to the RN window dimensions.
let latestFrame: null | WindowFrame = null

/** Latest trusted frame, or `null` before the first native delivery. */
export const getLatestWindowFrame = (): null | WindowFrame => latestFrame

/**
 * Stores a trusted frame and reports whether it actually changed. The caller
 * owns the notification, so a delivery that also applies insets emits exactly
 * one update instead of two.
 * @param width - Frame width in dp of the delivery's own event.
 * @param height - Frame height in dp of the delivery's own event.
 */
export const recordWindowFrame = (width: number, height: number): boolean => {
  if (latestFrame !== null && latestFrame.width === width && latestFrame.height === height)
    return false

  latestFrame = { height, width }

  return true
}

/** Test isolation only: forget the measured frame. */
export const resetWindowFrameForTests = (): void => {
  latestFrame = null
}
