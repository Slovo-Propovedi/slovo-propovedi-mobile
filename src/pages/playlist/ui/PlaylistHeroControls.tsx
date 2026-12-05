import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useWindowDimensions, View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { resolveViewportSize, useNativeWindowFrame } from 'shared/ui/layout'
import { COLORS, type ThemeColors, useTheme } from 'shared/ui/theme'
import { TouchableButton } from 'shared/ui/touchable-button'
import { isBrandColor } from '../lib/paletteColors'
import { type TrackToCache } from '../lib/PlaylistOfflineService'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { usePlaylistOfflineMenu } from '../lib/usePlaylistOfflineMenu'
import { HeroGlassButton } from './HeroGlassButton'
import { heroControlsStyles as styles } from './PlaylistHeroControls.styles'
import { HEADER_ICON_SIZE } from './styles'

// The side circles reuse the top-right island glyph size so the hero row and the
// header read as one icon system.
const ICON_SIZE = HEADER_ICON_SIZE
const PLAY_ICON_SIZE = 32
const PLAY_PILL_WIDTH_RATIO = 0.4
const ADD_OFFLINE_LABEL = 'Добавить все в офлайн'
const STOP_OFFLINE_LABEL = 'Остановить добавление в офлайн'
const CACHED_LABEL = 'Все проповеди в офлайне'
const PLAY_LABEL = 'Слушать плейлист'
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
  onPressPlayAll,
  onScrollToList,
  palette,
  playlistTitle,
  theme,
  tracksData,
}: {
  cacheStatus: PlaylistCacheStatus
  isPlayAllDisabled: boolean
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
  const pillIconColor = isBrandBackground ? COLORS.primary : palette.bottomColor

  const offlineButton = offline.isCaching ? (
    <HeroGlassButton
      isLight={glassIsLight}
      onPress={offline.handleStopCaching}
      accessibilityLabel={STOP_OFFLINE_LABEL}
    >
      <MaterialCommunityIcons size={ICON_SIZE} color={glassIconColor} name='stop-circle-outline' />
    </HeroGlassButton>
  ) : (
    <HeroGlassButton
      isLight={glassIsLight}
      onPress={offline.handleAddAllToOfflineConfirm}
      disabled={offline.allCached || isAddAllDisabled}
      accessibilityLabel={offline.allCached ? CACHED_LABEL : ADD_OFFLINE_LABEL}
    >
      <MaterialCommunityIcons
        size={ICON_SIZE}
        color={glassIconColor}
        name={offline.allCached ? 'check-circle-outline' : 'cloud-download'}
      />
    </HeroGlassButton>
  )

  return (
    <View style={styles.row}>
      {offlineButton}
      <OnboardingTarget id='playlist.playback'>
        <TouchableButton
          onPress={onPressPlayAll}
          disabled={isPlayAllDisabled}
          accessibilityLabel={PLAY_LABEL}
          style={[
            styles.playPill,
            { backgroundColor: pillBackground, width: viewportWidth * PLAY_PILL_WIDTH_RATIO },
            isPlayAllDisabled && styles.playPillDisabled,
          ]}
        >
          <MaterialCommunityIcons name='play' size={PLAY_ICON_SIZE} color={pillIconColor} />
        </TouchableButton>
      </OnboardingTarget>
      <HeroGlassButton
        isLight={glassIsLight}
        onPress={onScrollToList}
        accessibilityLabel={SCROLL_LABEL}
      >
        <MaterialCommunityIcons size={ICON_SIZE} name='arrow-down' color={glassIconColor} />
      </HeroGlassButton>
    </View>
  )
}
