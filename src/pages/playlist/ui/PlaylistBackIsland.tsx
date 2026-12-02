import { type Href, usePathname } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { BAR_CIRCLE_SIZE } from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { PlaylistIslandGlass } from './PlaylistIslandGlass'

const LISTEN_ROUTE = '/listen'
const SEARCH_ROUTE = '/search'

/**
 * Left top-bar island: the shared back button inside a strict glass circle.
 * The diameter mirrors the mini player's collapsed search circle (48dp), so the
 * two top-bar islands read as the same app-wide glass. The screen mounts from
 * both stacks, so the no-history fallback follows the current pathname. The
 * chevron follows the glass lightness (theme text), not the artwork palette.
 * @param props - Island theme.
 * @param props.isLight - Active theme, selecting the shared glass recipe.
 */
export const PlaylistBackIsland = ({ isLight }: { isLight: boolean }) => {
  const pathname = usePathname()
  const { currentTheme } = useTheme()
  const fallbackRoute: Href = pathname.startsWith(SEARCH_ROUTE) ? SEARCH_ROUTE : LISTEN_ROUTE

  return (
    <PlaylistIslandGlass
      edge='left'
      isLight={isLight}
      style={styles.island}
      testID='playlist-back-island'
    >
      {/* The shared back button carries its own -8 native-header offset; the
          box shifts it back so the chevron is centered in the circle while the
          48dp touch target stays intact. */}
      <View style={styles.iconBox} testID='playlist-back-icon-box'>
        <HeaderBackButton tintColor={currentTheme.text} fallbackRoute={fallbackRoute} />
      </View>
    </PlaylistIslandGlass>
  )
}

const styles = StyleSheet.create({
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  island: {
    alignItems: 'center',
    height: BAR_CIRCLE_SIZE,
    justifyContent: 'center',
    width: BAR_CIRCLE_SIZE,
  },
})
