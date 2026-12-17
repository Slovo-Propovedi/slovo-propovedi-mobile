import { ListItemBase } from 'entities/list-item'
import { type APITypes } from 'shared/api'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { styles } from './styles'

// Строка плейлиста в детали проповеди: обложка и название.
// Тап открывает деталь плейлиста внутри админки.
export const SermonPlaylistRow = ({
  listFocus,
  onPress,
  playlist,
}: {
  listFocus?: ListFocusGate
  onPress: () => void
  playlist: APITypes.PlaylistEntity
}) => (
  <ListItemBase
    movingTitle
    onPress={onPress}
    variant='surface'
    listFocus={listFocus}
    title={playlist.title}
    artwork={playlist.artwork}
    style={styles.playlistRow}
    blurhash={playlist.cover?.blurhash}
    imageWidth={playlist.cover?.imageWidth}
    imageHeight={playlist.cover?.imageHeight}
  />
)
