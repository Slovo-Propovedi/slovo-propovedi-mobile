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
 * Playlist toggle of the actions row: opens the queue, or returns to the cover
 * when the queue is open. Its parent transport slot centres it under play.
 * @param root0 - Toggle props.
 * @param root0.canOpenPlaylist - Whether the current context is a real playlist.
 * @param root0.isPlaylistOpen - Whether the inline queue is open.
 * @param root0.onOpenPlaylist - Opens the queue, or closes it in list mode.
 * @param root0.playlistCoverColor - Cover palette primary color for the highlight.
 * @param root0.styles - Fullscreen player styles.
 */
export const PlayerPlaylistToggle = ({
  canOpenPlaylist,
  isPlaylistOpen,
  onOpenPlaylist,
  playlistCoverColor,
  styles,
}: {
  canOpenPlaylist: boolean
  isPlaylistOpen: boolean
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
    <OnboardingTarget id='player-fullscreen.playlist'>
      <IconButton
        ref={restrictedCursorRef}
        style={styles.sideControl}
        accessibilityLabel={playlistLabel}
        onPress={canOpenPlaylist ? onOpenPlaylist : showNoPlaylistInfo}
        accessibilityState={canOpenPlaylist ? undefined : { disabled: true }}
        Icon={
          <View style={[playlistToggleStyles.chip, isPlaylistOpen && playlistToggleStyles.active]}>
            <Entypo
              name='list'
              style={[
                styles.controlIcon,
                activeIconColor && { color: activeIconColor },
                !canOpenPlaylist && styles.controlIconDisabled,
              ]}
            />
          </View>
        }
      />
    </OnboardingTarget>
  )
}
