import { type Href, usePathname } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { TAB_BAR_ISLAND_HEIGHT } from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { PlaylistIslandGlass } from './PlaylistIslandGlass'

const LISTEN_ROUTE = '/listen'
const SEARCH_ROUTE = '/search'
const BACK_ICON_SIZE = 36
// Measured on the 440 dpi device after growing the glyph to 36: with the old
// -0.4 nudge the chevron's ink mass lands ~0.31 px (≈0.11 dp) left of the
// visible 48 dp circle centre — dead centre optically. The user wants it a
// touch further left, so the extra 0.4 dp bias lands the mass ~1.7 px (≈0.6 dp)
// left of centre. The shared button keeps its own -8 native-header offset.
const CHEVRON_CENTERING_OFFSET_DP = -0.8

/**
 * Left top-bar island: the shared back button inside a strict glass circle.
 * The diameter is the collapsed bar-line size (`TAB_BAR_ISLAND_HEIGHT`), the
 * same source the tab-bar island and the mini-player pill use when they fold
 * into one row. The screen mounts from both stacks, so the no-history fallback
 * follows the current pathname. The chevron follows the glass lightness (theme
 * text), not the artwork palette.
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
      shape='circle'
      isLight={isLight}
      style={styles.island}
      testID='playlist-back-island'
    >
      {/* The shared back button carries its own -8 native-header offset; the
          wrapper shifts it back so the chevron stays centered in the circle
          while the 48dp touch target stays intact. */}
      <View style={styles.iconBox} testID='playlist-back-icon-box'>
        <HeaderBackButton
          iconSize={BACK_ICON_SIZE}
          tintColor={currentTheme.text}
          fallbackRoute={fallbackRoute}
        />
      </View>
    </PlaylistIslandGlass>
  )
}

const styles = StyleSheet.create({
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    transform: [{ translateX: CHEVRON_CENTERING_OFFSET_DP }],
  },
  island: {
    height: TAB_BAR_ISLAND_HEIGHT,
    width: TAB_BAR_ISLAND_HEIGHT,
  },
})
