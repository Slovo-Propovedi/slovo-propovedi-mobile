import { MaterialCommunityIcons } from '@expo/vector-icons'
import { type FocusEvent, useWindowDimensions, View } from 'react-native'
import { BRAND_COLOR } from 'shared/brand'
import {
  useFocusTarget,
  useFocusTargetRegistration,
  useHeaderFocusEscapeTargets,
} from 'shared/lib/list-navigation'
import { useListFocusTargetId } from 'shared/ui'
import { resolveViewportSize, useNativeWindowFrame } from 'shared/ui/layout'
import { type ThemeColors, useTheme } from 'shared/ui/theme'
import { isBrandColor } from '../lib/paletteColors'
import { type TrackToCache } from '../lib/PlaylistOfflineService'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { usePlaylistOfflineMenu } from '../lib/usePlaylistOfflineMenu'
import { HeroGlassButton } from './HeroGlassButton'
import { heroControlsStyles as styles } from './PlaylistHeroControls.styles'
import { PlaylistHeroOfflineButton } from './PlaylistHeroOfflineButton'
import { PlaylistHeroPlayButton } from './PlaylistHeroPlayButton'
import { HEADER_ICON_SIZE } from './styles'

// Side circles reuse the header island glyph size so both read as one icon system.
const ICON_SIZE = HEADER_ICON_SIZE
const PLAY_PILL_WIDTH_RATIO = 0.4
const SCROLL_LABEL = 'Показать список проповедей'

/**
 * Hero controls: the offline-download circle, the icon-only play pill and the
 * scroll-to-list circle. Icons mirror the header menu exactly: cloud while
 * idle, stop-circle while caching and check-circle once fully cached. The
 * offline state and handlers are the same ones the header menu uses
 * (`usePlaylistOfflineMenu`), so both stay in sync.
 * @param props - Palette, theme, playlist cache source and screen handlers.
 * @param props.cacheStatus - Shared cache-status snapshot for the hero tracks.
 * @param props.isPlayAllDisabled - Whether the playlist has no playable target.
 * @param props.onActionFocus - Reports a focused action button for chrome scroll.
 * @param props.onPressPlayAll - Starts the smart play-all target.
 * @param props.onScrollToList - Scrolls the list past the hero header.
 * @param props.palette - Resolved artwork palette for contrast colors.
 * @param props.playlistTitle - Title used by offline notifications.
 * @param props.theme - Active theme; owns the brand-background pill contrast.
 * @param props.tracksData - Tracks the offline button caches.
 */
export const PlaylistHeroControls = ({
  cacheStatus,
  isPlayAllDisabled,
  onActionFocus,
  onPressPlayAll,
  onScrollToList,
  palette,
  playlistTitle,
  theme,
  tracksData,
}: {
  cacheStatus: PlaylistCacheStatus
  isPlayAllDisabled: boolean
  onActionFocus?: (event: FocusEvent) => void
  onPressPlayAll: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  playlistTitle: string
  theme: ThemeColors
  tracksData: TrackToCache[]
}) => {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()
  const nativeFrame = useNativeWindowFrame()
  // The pill width follows the same trusted viewport as the hero cover: on a
  // rotation the native frame describes the new orientation ~1 s before the
  // Dimensions event, so the pill must switch on it instead of the lagging width.
  const { width: viewportWidth } = resolveViewportSize(nativeFrame, windowWidth, windowHeight)
  const { isLight } = useTheme()
  const listFocusTargetId = useListFocusTargetId()
  const headerTargets = useHeaderFocusEscapeTargets()
  const searchTargetId = useFocusTarget('pageSearch')
  // The hero action row is the page's focus step between the top chrome and the
  // list container: Down from the tab bar / header lands here, Down again enters
  // the list, and Up returns to the search field or the header islands.
  const registerActionTarget = useFocusTargetRegistration('pageAction')
  const offline = usePlaylistOfflineMenu(tracksData, playlistTitle, cacheStatus)
  // Glass icons follow the glass lightness (theme text); the play pill is not
  // glass and keeps the palette contrast below.
  const glassIconColor = theme.text
  // Same theme glass variant as the islands, tab bar and mini player: only the
  // button size/shape differs, never the glass treatment.
  const glassIsLight = isLight
  const isAddAllDisabled = offline.isAddAllToOfflineDisabled || !offline.isOfflineItemsVisible
  const isBrandBackground = isBrandColor(palette.bottomColor)
  const pillBackground = isBrandBackground ? theme.background : palette.colors.text
  const pillIconColor = isBrandBackground ? BRAND_COLOR : palette.bottomColor

  return (
    <View style={styles.row}>
      <PlaylistHeroOfflineButton
        isLight={glassIsLight}
        onFocus={onActionFocus}
        iconColor={glassIconColor}
        isCaching={offline.isCaching}
        allCached={offline.allCached}
        nextFocusDown={listFocusTargetId}
        onPressStop={offline.handleStopCaching}
        nextFocusUp={searchTargetId ?? headerTargets.up}
        onPressAdd={offline.handleAddAllToOfflineConfirm}
        isDisabled={offline.allCached || isAddAllDisabled}
      />
      <PlaylistHeroPlayButton
        onFocus={onActionFocus}
        onPress={onPressPlayAll}
        iconColor={pillIconColor}
        isDisabled={isPlayAllDisabled}
        backgroundColor={pillBackground}
        nextFocusDown={listFocusTargetId}
        width={viewportWidth * PLAY_PILL_WIDTH_RATIO}
        nextFocusUp={searchTargetId ?? headerTargets.up}
      />
      <HeroGlassButton
        isLight={glassIsLight}
        onFocus={onActionFocus}
        onPress={onScrollToList}
        ref={registerActionTarget}
        accessibilityLabel={SCROLL_LABEL}
        nextFocusDown={listFocusTargetId}
        nextFocusUp={searchTargetId ?? headerTargets.up}
      >
        <MaterialCommunityIcons size={ICON_SIZE} name='arrow-down' color={glassIconColor} />
      </HeroGlassButton>
    </View>
  )
}
