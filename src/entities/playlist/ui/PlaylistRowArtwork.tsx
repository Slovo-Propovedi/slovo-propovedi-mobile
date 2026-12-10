import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, View } from 'react-native'
import { validate as uuidValidate } from 'uuid'
import { AVATAR_CONTENT_SIZE_RATIO, CoverImage, PlaylistLetterAvatar } from 'shared/ui'
import { RADIUSES, useTheme } from 'shared/ui/theme'
import { type PlaylistData } from '../lib/playlistDataSchema'
import { FAVORITES_PLAYLIST } from '../localPlaylists'

const HEART_ICON = 'heart'
const COVER_TEST_ID = 'playlist-row-artwork'

/**
 * Artwork slot of a playlist row: the favorites heart marker, the letter tile
 * of a local (non-server) playlist, or the cover of a server playlist. The id
 * shape decides — favorites and local ids are not UUIDs, server ids are.
 * @param root0 - Компонентные пропсы строки.
 * @param root0.playlist - Плейлист, чья обложка показывается.
 * @param root0.size - Сторона квадрата в пикселях.
 */
export const PlaylistRowArtwork = ({
  playlist,
  size,
}: {
  playlist: PlaylistData
  size: number
}) => {
  const { currentTheme } = useTheme()

  if (playlist.id === FAVORITES_PLAYLIST.id)
    return (
      <View
        style={[
          styles.markerTile,
          {
            backgroundColor: currentTheme.surface,
            borderRadius: RADIUSES.low,
            height: size,
            width: size,
          },
        ]}
      >
        <Ionicons
          name={HEART_ICON}
          color={currentTheme.primary}
          size={size * AVATAR_CONTENT_SIZE_RATIO}
        />
      </View>
    )

  if (!uuidValidate(playlist.id)) return <PlaylistLetterAvatar size={size} title={playlist.title} />

  return (
    <CoverImage
      uri={playlist.artwork}
      testID={COVER_TEST_ID}
      blurhash={playlist.cover?.blurhash}
      imageWidth={playlist.cover?.imageWidth}
      imageHeight={playlist.cover?.imageHeight}
      style={[styles.cover, { height: size, width: size }]}
    />
  )
}

const styles = StyleSheet.create({
  cover: {
    borderRadius: RADIUSES.low,
  },
  markerTile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
