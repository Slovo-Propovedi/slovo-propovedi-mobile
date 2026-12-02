import { type ColorValue, View } from 'react-native'
import { createTracksListStyles } from 'entities/track-list'
import { useTheme } from 'shared/ui/theme'

export const PlaylistTrackSeparator = ({ color }: { color?: ColorValue }) => {
  const { currentTheme } = useTheme()
  const tracksListStyles = createTracksListStyles(currentTheme)

  return (
    <View
      style={[
        tracksListStyles.divider,
        color === undefined ? undefined : { backgroundColor: color },
      ]}
    />
  )
}
