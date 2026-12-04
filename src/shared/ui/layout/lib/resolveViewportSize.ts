import { type WindowFrame } from './insetsCacheFrame'

/**
 * Picks the freshest viewport size. The trusted native frame wins only when it
 * describes the OTHER orientation than the RN window dimensions: that is the
 * rotation window, where `useWindowDimensions` still reports the previous
 * orientation and geometry derived from it is sized for the old screen (the
 * playlist hero cover growing past the landscape viewport, the play pill staying
 * portrait-narrow). A same-orientation difference is an ordinary resize (split
 * screen, window drag), where the live window dimensions are authoritative.
 * @param nativeFrame - Frame delivered by the native inset-sync event, if any.
 * @param windowWidth - Live RN window width in dp.
 * @param windowHeight - Live RN window height in dp.
 */
export const resolveViewportSize = (
  nativeFrame: null | WindowFrame,
  windowWidth: number,
  windowHeight: number,
): { height: number; width: number } => {
  if (nativeFrame === null) return { height: windowHeight, width: windowWidth }

  const nativeIsLandscape = nativeFrame.width > nativeFrame.height
  const windowIsLandscape = windowWidth > windowHeight

  return nativeIsLandscape === windowIsLandscape
    ? { height: windowHeight, width: windowWidth }
    : { height: nativeFrame.height, width: nativeFrame.width }
}
