import { type WindowFrame } from './insetsCacheFrame'

const finiteNonNegative = (value: number): number =>
  Number.isFinite(value) && value > 0 ? value : 0

const hasFinitePositiveSize = (width: number, height: number): boolean =>
  Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0

/**
 * Picks the freshest viewport size. The trusted native frame wins only when it
 * describes the OTHER orientation than the RN window dimensions: that is the
 * rotation window, where `useWindowDimensions` still reports the previous
 * orientation and geometry derived from it is sized for the old screen (the
 * playlist hero cover growing past the landscape viewport, the play pill staying
 * portrait-narrow). A same-orientation difference is an ordinary resize (split
 * screen, window drag), where the live window dimensions are authoritative.
 * Unresolved or malformed dimensions (NaN/undefined/non-positive) are parsed
 * at this boundary: an invalid native frame is ignored, and the live window
 * dimensions are sanitized to finite non-negative numbers so downstream
 * geometry can never receive NaN.
 * @param nativeFrame - Frame delivered by the native inset-sync event, if any.
 * @param windowWidth - Live RN window width in dp.
 * @param windowHeight - Live RN window height in dp.
 */
export const resolveViewportSize = (
  nativeFrame: null | WindowFrame,
  windowWidth: number,
  windowHeight: number,
): { height: number; width: number } => {
  const safeWindow = {
    height: finiteNonNegative(windowHeight),
    width: finiteNonNegative(windowWidth),
  }
  if (nativeFrame === null || !hasFinitePositiveSize(nativeFrame.width, nativeFrame.height))
    return safeWindow

  const nativeIsLandscape = nativeFrame.width > nativeFrame.height
  const windowIsLandscape = safeWindow.width > safeWindow.height

  return nativeIsLandscape === windowIsLandscape
    ? safeWindow
    : { height: nativeFrame.height, width: nativeFrame.width }
}
