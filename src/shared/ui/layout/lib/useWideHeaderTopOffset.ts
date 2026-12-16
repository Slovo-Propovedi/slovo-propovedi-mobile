import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { isTVPlatform } from '../../../lib/tv/isTVPlatform'
import { WIDE_TOP_ROW_OFFSET } from '../bottomBarLayout'
import { useIsWideLayout } from './useIsWideLayout'

/**
 * Screen-space top edge of the floating wide header row, or `null` when the
 * native header keeps its own placement.
 *
 * Desktop web (the tab bar is positioned on top in the wide layout) and Android
 * TV (the safe-area top is the screen edge — no status bar) align the header
 * islands with the tab island's top line (`WIDE_TOP_ROW_OFFSET` below the
 * safe-area top). Phone/tablet native (real status-bar inset) and compact
 * mobile web (tab bar at the bottom) keep the native header placement unchanged.
 * @returns Screen-space `top` for the floating header row, or `null` to keep the native one.
 */
export const useWideHeaderTopOffset = (): null | number => {
  const isWide = useIsWideLayout()
  const { top } = useSafeAreaInsets()
  const isAlignedPlatform = Platform.OS === 'web' || isTVPlatform()

  if (!isWide || !isAlignedPlatform) return null

  return top + WIDE_TOP_ROW_OFFSET
}
