import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PLAYER_SIZES } from '../../theme/themed'
import {
  BAR_OUTER_GAP,
  BAR_ROW_MIN_HEIGHT,
  BAR_TOP_ISLAND_MARGIN,
  WIDE_BAR_ROW_HEIGHT,
  WIDE_CONTENT_TOP_GAP,
} from '../bottomBarLayout'
import { useBarBottomPadding } from './useBarBottomPadding'
import { useInsetsSpace } from './useInsetsSpace'
import { useIsWideLayout } from './useIsWideLayout'

/**
 * Space the floating chrome occupies around screen content. Compact keeps the
 * tab bar and mini player at the bottom; wide moves the tab island to the top,
 * so screens reserve the top chrome instead and leave only the mini pill below.
 *
 * Both sides derive from one authority: the wide pill sits on the chrome's
 * bottom padding (`useBarBottomPadding`), and the top reserves the islands row's
 * CONTENT height — the derived row also carries the bottom padding, which must
 * not inflate the top chrome.
 *
 * The bar height is derived from the layout mode and the CONSTANT chrome bottom
 * padding (the bottom inset is off), never from `tabBarHeightAtom`: the atom is
 * published a React hop later and would split the content's top and bottom
 * paddings across commits. The atom remains the player worklet channel only.
 *
 * `topChromeScrollInset` is the part of `topChromeHeight` that belongs to a
 * scroll container's CONTENT, not to the screen layout: the safe-area strip
 * stays outside the scroller, while the island clearance lives in the content.
 * That keeps the first item below the island at rest yet lets it scroll under
 * the floating glass instead of being clipped by an opaque full-width band.
 *
 * The top edge is the LIVE safe-area delivery (`useSafeAreaInsets`), read only
 * for this computed top-chrome height; the top/lateral padding itself is owned
 * by `InsetSyncView` (from the per-orientation inset cache), whose native view
 * also places its single content container at the padded box for the frames
 * before the commit, so the island row and the content below it never disagree
 * on a rotation.
 *
 * `bottomChromeSpaceStyle` is the animated `height` of a trailing spacer that
 * replaces the content's bottom padding: an animated `paddingBottom` inside
 * `contentContainerStyle` is not supported by Reanimated, so the reserve lives
 * in a spacer instead. The spacer height is constant per layout mode (the bottom
 * inset is off), so it never re-settles on an inset delivery.
 */
export const useScreenChromePadding = (): {
  bottomBarHeight: number
  bottomChromeHeight: number
  bottomChromeSpaceStyle: ReturnType<typeof useInsetsSpace>
  topChromeHeight: number
  topChromeScrollInset: number
} => {
  const isWide = useIsWideLayout()
  const { top } = useSafeAreaInsets()
  const barBottomPadding = useBarBottomPadding()
  const bottomBarHeight = (isWide ? WIDE_BAR_ROW_HEIGHT : BAR_ROW_MIN_HEIGHT) + barBottomPadding
  const bottomChromeHeight = isWide
    ? PLAYER_SIZES.wideMiniPlayerHeight + barBottomPadding + BAR_OUTER_GAP
    : bottomBarHeight + PLAYER_SIZES.miniPlayerHeight
  const bottomChromeSpaceStyle = useInsetsSpace(bottomChromeHeight)

  if (!isWide)
    return {
      bottomBarHeight,
      bottomChromeHeight,
      bottomChromeSpaceStyle,
      topChromeHeight: 0,
      topChromeScrollInset: 0,
    }

  return {
    bottomBarHeight,
    bottomChromeHeight,
    bottomChromeSpaceStyle,
    topChromeHeight: top + BAR_TOP_ISLAND_MARGIN + WIDE_BAR_ROW_HEIGHT + BAR_OUTER_GAP,
    topChromeScrollInset:
      BAR_TOP_ISLAND_MARGIN + WIDE_BAR_ROW_HEIGHT + BAR_OUTER_GAP + WIDE_CONTENT_TOP_GAP,
  }
}
