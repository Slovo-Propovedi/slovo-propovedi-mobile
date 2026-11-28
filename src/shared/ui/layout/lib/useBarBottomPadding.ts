import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { isIOSUserAgent } from '../../../lib/hooks/isIOSUserAgent'
import { BAR_BOTTOM_INSET_MIN, getBarBottomPadding, IOS_WEB_ISLANDS_GAP } from '../bottomBarLayout'

/**
 * Bottom padding of the floating chrome (islands row, search pill, fullscreen
 * player controls). Native: a CONSTANT `BAR_BOTTOM_INSET_MIN` — the bottom
 * inset is deliberately off, so the chrome height never depends on a late
 * inset delivery and the derived tab-bar height is constant per layout mode.
 * Web: the visible bottom gap mirrors the expanded chrome's side insets
 * (uniform frame around the floating chrome, issue #154), while a larger real
 * inset (installed PWA safe-area line) still wins. On iOS web the shell is
 * `100lvh` (full physical screen, via the `ios-web` class from
 * ensureIosWebShellClass) — the earlier dvh shortfall is what letterboxed the
 * page — so only the islands' breathing gap remains and the probe is ignored
 * (it double-counts the OS band whenever it reports one).
 */
export const useBarBottomPadding = (): number => {
  const { bottom } = useSafeAreaInsets()
  const isWeb = Platform.OS === 'web'

  if (!isWeb) return BAR_BOTTOM_INSET_MIN
  if (isIOSUserAgent()) return IOS_WEB_ISLANDS_GAP

  return getBarBottomPadding(bottom, true)
}
