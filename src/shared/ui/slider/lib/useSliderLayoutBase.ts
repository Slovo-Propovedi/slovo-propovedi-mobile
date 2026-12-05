import { useWindowDimensions } from 'react-native'

/**
 * Layout basis of the slider cards: the window's SHORT side.
 *
 * On a phone the short side is the portrait width in both orientations, so a
 * rotation resizes no card at all — the card geometry is rotation-invariant by
 * construction, and there is no JS-derived size left to lag the native
 * relayout. Real resizes (split-screen divider, window resize) still change it,
 * because the short side changes.
 *
 * Deliberately NOT `useLayoutBaseWidth`: the chrome base keeps the live width
 * on web so a desktop window is not narrowed below the centred column. The
 * slider follows the short side on every platform (web included) — the
 * `MAX_SLIDER_LAYOUT_BASIS` cap applied downstream keeps cards at the biggest
 * phone proportions.
 */
export const useSliderLayoutBase = (): number => {
  const { height, width } = useWindowDimensions()

  return Math.min(width, height)
}
