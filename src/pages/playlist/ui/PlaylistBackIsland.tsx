import { type Href, usePathname } from 'expo-router'
import { type ColorValue, StyleSheet } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { BAR_CIRCLE_SIZE } from 'shared/ui/layout'
import { PlaylistIslandGlass } from './PlaylistIslandGlass'

const LISTEN_ROUTE = '/listen'
const SEARCH_ROUTE = '/search'

/**
 * Left top-bar island: the shared back button inside a strict glass circle.
 * The diameter mirrors the mini player's collapsed search circle (48dp), so the
 * two top-bar islands read as the same app-wide glass. The screen mounts from
 * both stacks, so the no-history fallback follows the current pathname.
 * @param props - Island colors and theme.
 * @param props.iconColor - Chevron tint from the palette presentation.
 * @param props.isLight - Active theme, selecting the shared glass recipe.
 */
export const PlaylistBackIsland = ({
  iconColor,
  isLight,
}: {
  iconColor: ColorValue
  isLight: boolean
}) => {
  const pathname = usePathname()
  const fallbackRoute: Href = pathname.startsWith(SEARCH_ROUTE) ? SEARCH_ROUTE : LISTEN_ROUTE

  return (
    <PlaylistIslandGlass
      edge='left'
      isLight={isLight}
      style={styles.island}
      testID='playlist-back-island'
    >
      <HeaderBackButton tintColor={iconColor} fallbackRoute={fallbackRoute} />
    </PlaylistIslandGlass>
  )
}

const styles = StyleSheet.create({
  island: {
    alignItems: 'center',
    height: BAR_CIRCLE_SIZE,
    justifyContent: 'center',
    width: BAR_CIRCLE_SIZE,
  },
})
