import { Entypo } from '@expo/vector-icons'
import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { PlayerRepeatToggle } from 'entities/player'
import { type AudioPlayerData } from 'entities/sermon'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { darkenHex } from '../../lib/darkenHex'
import { showNoPlaylistInfo } from '../../lib/noPlaylistInfo'
import { useRestrictedCursor } from '../../lib/useRestrictedCursor'
import { type createStyles } from '../ExpandablePlayer/styles'
import { playerLateralGutterEdge } from './playerLateralGutter'
import { PlayerMenuAnchor } from './PlayerMenuAnchor'
import { playlistToggleStyles } from './playlistToggleStyles'

const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const BACK_TO_COVER_LABEL = 'Показать обложку'

/**
 * Second controls row (repeat / playlist / ⋮-menu): the three buttons cluster in
 * the centre with equal gaps. The doubled edge inset stays as row padding, so the
 * cluster centres inside the safe area; in list mode playlist returns to cover.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon for the menu anchor.
 * @param root0.canOpenPlaylist - Whether the current context is a real playlist.
 * @param root0.insets - Applied lateral safe-area insets.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.isCached - Whether the current sermon is available offline.
 * @param root0.isPlaylistOpen - Whether the inline queue is open.
 * @param root0.onOpenPlaylist - Opens the queue, or closes it in list mode.
 * @param root0.onOpenSoundSettings - Opens the sound settings sheet.
 * @param root0.onShowDetails - Opens the details overlay.
 * @param root0.onToggleCache - Downloads/removes the current sermon.
 * @param root0.playlistCoverColor - Cover palette primary color for the highlight.
 * @param root0.setShowMenu - Toggles the song menu popover.
 * @param root0.showMenu - Whether the song menu popover is open.
 * @param root0.styles - Fullscreen player styles.
 * @param root0.visualState - Visual state of the current track cache.
 */
export const PlayerActionsRow = ({
  audio,
  canOpenPlaylist,
  insets,
  isCached,
  isPlaylistOpen = false,
  onOpenPlaylist,
  onOpenSoundSettings,
  onShowDetails,
  onToggleCache,
  playlistCoverColor,
  setShowMenu,
  showMenu,
  styles,
  visualState,
}: {
  audio: AudioPlayerData
  /** Whether the current context is a real playlist (the playlist button acts on press). */
  canOpenPlaylist: boolean
  insets: { left: number; right: number }
  isCached?: boolean
  /** Whether the inline queue is open, turning the playlist button into back-to-cover. */
  isPlaylistOpen?: boolean
  onOpenPlaylist: () => void
  onOpenSoundSettings: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  /** Cover palette primary color; the active icon darkens it for contrast. */
  playlistCoverColor?: null | string
  setShowMenu: (show: boolean) => void
  showMenu: boolean
  styles: ReturnType<typeof createStyles>
  visualState: TrackCacheVisualState
}) => {
  const restrictedCursorRef = useRestrictedCursor(!canOpenPlaylist)
  const playlistLabel = isPlaylistOpen ? BACK_TO_COVER_LABEL : OPEN_PLAYLIST_LABEL
  const activeIconColor =
    isPlaylistOpen && playlistCoverColor ? darkenHex(playlistCoverColor) : undefined

  return (
    <View
      style={[
        styles.actionsRow,
        {
          paddingLeft: playerLateralGutterEdge(insets.left),
          paddingRight: playerLateralGutterEdge(insets.right),
        },
      ]}
    >
      <OnboardingTarget id='player-fullscreen.repeat'>
        <PlayerRepeatToggle
          style={styles.sideControl}
          inactiveColor={withAlpha(COLORS.white, PLAYER_ICON_ALPHA)}
        />
      </OnboardingTarget>
      <OnboardingTarget id='player-fullscreen.playlist'>
        <IconButton
          ref={restrictedCursorRef}
          accessibilityLabel={playlistLabel}
          onPress={canOpenPlaylist ? onOpenPlaylist : showNoPlaylistInfo}
          accessibilityState={canOpenPlaylist ? undefined : { disabled: true }}
          style={[styles.sideControl, isPlaylistOpen && playlistToggleStyles.active]}
          Icon={
            <Entypo
              name='list'
              style={[
                styles.controlIcon,
                activeIconColor && { color: activeIconColor },
                !canOpenPlaylist && styles.controlIconDisabled,
              ]}
            />
          }
        />
      </OnboardingTarget>
      <PlayerMenuAnchor
        audio={audio}
        styles={styles}
        isCached={isCached}
        showMenu={showMenu}
        setShowMenu={setShowMenu}
        visualState={visualState}
        onShowDetails={onShowDetails}
        onToggleCache={onToggleCache}
        onOpenSoundSettings={onOpenSoundSettings}
        onboardingTargetId='player-fullscreen.menu'
      />
    </View>
  )
}
