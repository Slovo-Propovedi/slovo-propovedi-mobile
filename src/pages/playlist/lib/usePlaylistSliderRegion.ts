import { useWebFocusWithin } from 'shared/lib/focus-visibility'
import { LISTEN_SLIDER_CARD_HINTS, LISTEN_SLIDER_HINTS } from 'shared/ui'

const SLIDER_REGION_SELECTOR = '[data-testid="slider-root"]'
const SLIDER_CARD_SELECTOR = '[data-testid="slider-item"]'

/**
 * Restore slider region state of the playlist page on web: `isRegionFocused`
 * drives the region chip visibility, and `hints` follow the focused target —
 * a card adds the horizontal card-roving pair, a header shows the base pairs.
 * @returns Region visibility and the hint pairs for the focused target.
 */
export const usePlaylistSliderRegion = () => {
  const isRegionFocused = useWebFocusWithin(SLIDER_REGION_SELECTOR)
  const isCardFocused = useWebFocusWithin(SLIDER_CARD_SELECTOR)

  return {
    hints: isCardFocused ? LISTEN_SLIDER_CARD_HINTS : LISTEN_SLIDER_HINTS,
    isRegionFocused,
  }
}
