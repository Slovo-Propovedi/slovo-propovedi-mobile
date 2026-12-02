import { type ColorValue, View } from 'react-native'
import { createTracksListStyles } from 'entities/track-list'
import { useTheme } from 'shared/ui/theme'

/**
 * Playlist track divider. The base divider is flush right for every other list;
 * the playlist surface passes `rightInset` so the line stops on the same gutter
 * as the content, while search/history/offline keep the to-the-edge contract.
 * @param props - Palette color and the playlist-only right inset.
 * @param props.color - Palette separator color override.
 * @param props.rightInset - Right margin override; omitted keeps the base 0.
 */
export const PlaylistTrackSeparator = ({
  color,
  rightInset,
}: {
  color?: ColorValue
  rightInset?: number
}) => {
  const { currentTheme } = useTheme()
  const tracksListStyles = createTracksListStyles(currentTheme)

  return (
    <View
      style={[
        tracksListStyles.divider,
        color === undefined ? undefined : { backgroundColor: color },
        rightInset === undefined ? undefined : { marginRight: rightInset },
      ]}
    />
  )
}
