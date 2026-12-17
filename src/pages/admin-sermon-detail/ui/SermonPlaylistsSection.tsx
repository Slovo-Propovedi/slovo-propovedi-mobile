import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { useTheme } from 'shared/ui/theme'
import { useSermonPlaylistsFocus } from '../lib/useSermonPlaylistsFocus'
import { SermonPlaylistRow } from './SermonPlaylistRow'
import { styles } from './styles'

export const SermonPlaylistsSection = ({ playlists }: { playlists: APITypes.PlaylistEntity[] }) => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const { containerProps, getRowFocus } = useSermonPlaylistsFocus(playlists.length)

  return (
    <>
      <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>
        {`Плейлисты (${playlists.length})`}
      </Text>
      {playlists.length === 0 ? (
        <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>
          Проповедь не в плейлистах
        </Text>
      ) : (
        <View {...containerProps}>
          {playlists.map((playlist, index) => (
            <SermonPlaylistRow
              key={playlist.id}
              playlist={playlist}
              listFocus={getRowFocus(index)}
              onPress={() =>
                router.push({ params: { id: playlist.id }, pathname: '/admin/playlists/[id]' })
              }
            />
          ))}
        </View>
      )}
    </>
  )
}
