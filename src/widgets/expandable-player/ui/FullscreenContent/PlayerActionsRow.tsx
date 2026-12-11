import { Entypo } from '@expo/vector-icons'
import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { IconButton } from 'shared/ui/icon-button'
import { darkenHex } from '../../lib/darkenHex'
import { showNoPlaylistInfo } from '../../lib/noPlaylistInfo'
import { useRestrictedCursor } from '../../lib/useRestrictedCursor'
import { type createStyles } from '../ExpandablePlayer/styles'
import { playlistToggleStyles } from './playlistToggleStyles'

const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const BACK_TO_COVER_LABEL = 'Показать обложку'

/**
 * Second controls row: only the playlist view toggle (repeat and the song menu
 * moved up to the transport row). In list mode it turns into the back-to-cover
 * circle with the palette-highlighted icon.
 * @param root0 - Row props.
 * @param root0.canOpenPlaylist - Whether the current context is a real playlist.
 * @param root0.isPlaylistOpen - Whether the inline queue is open.
 * @param root0.onOpenPlaylist - Opens the queue, or closes it in list mode.
 * @param root0.playlistCoverColor - Cover palette primary color for the highlight.
 * @param root0.styles - Fullscreen player styles.
 */
export const PlayerActionsRow = ({
  canOpenPlaylist,
  isPlaylistOpen = false,
  onOpenPlaylist,
  playlistCoverColor,
  styles,
}: {
  canOpenPlaylist: boolean
  isPlaylistOpen?: boolean
  onOpenPlaylist: () => void
  /** Cover palette primary color; the active icon darkens it for contrast. */
  playlistCoverColor?: null | string
  styles: ReturnType<typeof createStyles>
}) => {
  const restrictedCursorRef = useRestrictedCursor(!canOpenPlaylist)
  const playlistLabel = isPlaylistOpen ? BACK_TO_COVER_LABEL : OPEN_PLAYLIST_LABEL
  const activeIconColor =
    isPlaylistOpen && playlistCoverColor ? darkenHex(playlistCoverColor) : undefined

  return (
    <View style={styles.actionsRow}>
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
    </View>
  )
}
