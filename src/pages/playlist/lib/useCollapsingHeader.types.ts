import { type SharedValue, type useAnimatedScrollHandler } from 'react-native-reanimated'
import { type createPullRevealGesture } from './createPullRevealGesture'

export interface UseCollapsingHeaderResult {
  /** Collapses the pill imperatively (Escape, hardware Back) and resets its query. */
  closeSearch: () => void
  /** Downward content translation while the user pulls at the top. */
  contentPull: SharedValue<number>
  headerImageHeight: number
  /** Focus mirror the pill field writes and the scroll handler clears. */
  isSearchFieldFocused: SharedValue<boolean>
  /** Fully revealed: the only state where the pill accepts touches. */
  isSearchVisible: boolean
  /** Reveals the pill imperatively (keyboard, D-pad) without the pull pose. */
  openSearch: () => void
  /** Pan over the list that measures the pull-to-reveal at the top. */
  pullGesture: ReturnType<typeof createPullRevealGesture>
  /** Rendered height of the pill: 0 hidden, animated to full on completion. */
  revealHeight: SharedValue<number>
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  scrollY: SharedValue<number>
}
