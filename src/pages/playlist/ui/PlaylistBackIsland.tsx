import { type Href, usePathname } from 'expo-router'
import { type ColorValue } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { type ArtworkPaletteColors } from '../lib/paletteColors'
import { PlaylistGlassCapsule } from './PlaylistGlassCapsule'

const LISTEN_ROUTE = '/listen'
const SEARCH_ROUTE = '/search'

/**
 * Left top-bar island: the shared back button inside a glass capsule. The
 * screen mounts from both stacks, so the no-history fallback follows the
 * current pathname.
 * @param props - Island colors and palette.
 * @param props.iconColor - Chevron tint from the palette presentation.
 * @param props.isLight - Active theme, used for the glass fallback.
 * @param props.paletteColors - Palette colors for the capsule tint.
 */
export const PlaylistBackIsland = ({
  iconColor,
  isLight,
  paletteColors,
}: {
  iconColor: ColorValue
  isLight: boolean
  paletteColors: ArtworkPaletteColors | null
}) => {
  const pathname = usePathname()
  const fallbackRoute: Href = pathname.startsWith(SEARCH_ROUTE) ? SEARCH_ROUTE : LISTEN_ROUTE

  return (
    <PlaylistGlassCapsule isLight={isLight} paletteColors={paletteColors}>
      <HeaderBackButton tintColor={iconColor} fallbackRoute={fallbackRoute} />
    </PlaylistGlassCapsule>
  )
}
