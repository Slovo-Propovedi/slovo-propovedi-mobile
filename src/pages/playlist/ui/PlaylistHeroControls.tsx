import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useWindowDimensions, View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { BRAND_COLOR } from 'shared/brand'
import { useFocusTargetRegistration, useHeaderFocusEscapeTargets } from 'shared/lib/list-navigation'
import { useListFocusTargetId } from 'shared/ui'
import { resolveViewportSize, useNativeWindowFrame } from 'shared/ui/layout'
import { type ThemeColors, useTheme } from 'shared/ui/theme'
import { TouchableButton } from 'shared/ui/touchable-button'
import { isBrandColor } from '../lib/paletteColors'
import { type TrackToCache } from '../lib/PlaylistOfflineService'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { usePlaylistOfflineMenu } from '../lib/usePlaylistOfflineMenu'
import { HeroGlassButton } from './HeroGlassButton'
import { heroControlsStyles as styles } from './PlaylistHeroControls.styles'
import { PlaylistHeroOfflineButton } from './PlaylistHeroOfflineButton'
import { HEADER_ICON_SIZE } from './styles'

// Side circles reuse the header island glyph size so both read as one icon system.
const ICON_SIZE = HEADER_ICON_SIZE
const PLAY_ICON_SIZE = 32
const PLAY_PILL_WIDTH_RATIO = 0.4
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
  const listFocusTargetId = useListFocusTargetId()
  const headerTargets = useHeaderFocusEscapeTargets()
  // The hero action row is the page's focus step between the top chrome and the
  // list container: Down from the tab bar / header lands here, Down again enters
  // the list, and Up returns to the header islands.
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
        iconColor={glassIconColor}
        isCaching={offline.isCaching}
        allCached={offline.allCached}
        nextFocusUp={headerTargets.up}
        nextFocusDown={listFocusTargetId}
        onPressStop={offline.handleStopCaching}
        onPressAdd={offline.handleAddAllToOfflineConfirm}
        isDisabled={offline.allCached || isAddAllDisabled}
      />
      <OnboardingTarget id='playlist.playback'>
        <TouchableButton
          onPress={onPressPlayAll}
          disabled={isPlayAllDisabled}
          nextFocusUp={headerTargets.up}
          accessibilityLabel={PLAY_LABEL}
          nextFocusDown={listFocusTargetId}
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
        ref={registerActionTarget}
        nextFocusUp={headerTargets.up}
        accessibilityLabel={SCROLL_LABEL}
        nextFocusDown={listFocusTargetId}
      >
        <MaterialCommunityIcons size={ICON_SIZE} name='arrow-down' color={glassIconColor} />
      </HeroGlassButton>
    </View>
  )
}
