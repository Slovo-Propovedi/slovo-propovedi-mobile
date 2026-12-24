/**
 * Alpha of the pinned band's backdrop copy.
 *
 * The copy is a full-window replica of the player backdrop, clipped to the
 * sticky header cell. It must be invisible while the header still sits in the
 * list flow: the real backdrop is right behind it then, and the copy's frame is
 * shifted off the window so its visible slice is misaligned — on the theme
 * surface fallback that misaligned slice reads as a solid slab behind the
 * header. It must be fully opaque exactly when the header pins, the first
 * moment a queue row can reach the band's bottom edge and the first moment the
 * copy's frame coincides with the real backdrop pixel for pixel.
 *
 * The gate is a hard step at the pin offset: the snap 0 → 1 happens on the
 * aligned pinned frame, so it is seamless, while any pre-pin alpha paints an
 * offset copy over the real backdrop.
 *
 * Worklet-safe: called directly by the band copy's animated style.
 * @param scrollY - Live vertical list offset.
 * @param pinOffset - Content Y at which the sticky header pins (cover block height).
 * @returns Copy opacity: 0 while in flow, 1 once pinned.
 */
export const getBandBackdropOpacity = (scrollY: number, pinOffset: number): number => {
  'worklet'

  return scrollY >= pinOffset ? 1 : 0
}
