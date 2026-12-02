import { Ionicons } from '@expo/vector-icons'
import { type ColorValue } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { IconButton } from 'shared/ui/icon-button'
import { resolveColor, useTheme } from 'shared/ui/theme'
import { usePlaylistShare } from '../lib/usePlaylistShare'
import { HEADER_ICON_SIZE, headerMenuButtonStyles } from './styles'

const SHARE_ICON = 'share-outline'
const SHARE_LABEL = 'Поделиться плейлистом'
const ignoreMenuClose = () => undefined

/**
 * Direct system-share trigger for the playlist top bar. It reuses the header
 * menu's share flow (`usePlaylistShare`) without opening the QR modal; the dots
 * menu keeps its own «Поделиться плейлистом» item.
 * @param props - Sharing source and icon tint.
 * @param props.iconColor - Icon tint; defaults to the theme text color.
 * @param props.playlist - Playlist whose link is shared.
 */
export const PlaylistShareButton = ({
  iconColor,
  playlist,
}: {
  iconColor?: ColorValue
  playlist: PlaylistData
}) => {
  const { currentTheme } = useTheme()
  const { canShare, sendShareLink } = usePlaylistShare(playlist, ignoreMenuClose)

  return (
    <IconButton
      disabled={!canShare}
      accessibilityLabel={SHARE_LABEL}
      onPress={() => void sendShareLink()}
      style={headerMenuButtonStyles.button}
      Icon={
        <Ionicons
          name={SHARE_ICON}
          size={HEADER_ICON_SIZE}
          color={resolveColor(iconColor, currentTheme.text)}
        />
      }
    />
  )
}
