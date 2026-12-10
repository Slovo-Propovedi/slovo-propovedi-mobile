import { type ReactElement, type ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list/@x/playlist'
import { CoverImage } from 'shared/ui/cover-image'
import { Modal } from 'shared/ui/modal'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { type PlaylistData } from '../lib/playlistDataSchema'

const TITLE = 'Выберите плейлист'
const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'

/**
 * Bottom-sheet picker shown when a searched sermon belongs to at least one
 * playlist. Mirrors the add-to-playlist modal pattern (`shared/ui/modal`);
 * guarded by the caller's `visible`. The first row plays the sermon without a
 * playlist context, the following rows start playback in the chosen playlist,
 * the backdrop closes without starting anything.
 * @param root0 - Picker props.
 * @param root0.containerWrapper - Page-owned wrapper around the dialog (dependency
 * inversion: the tour spotlights the picker window without this entity importing
 * `features/onboarding`).
 * @param root0.onClose - Dismiss without playing.
 * @param root0.onSelect - Play the sermon within the chosen playlist.
 * @param root0.onSelectWithoutPlaylist - Play the sermon without a playlist context.
 * @param root0.playlists - The sermon's playlists.
 * @param root0.visible - Whether the picker is shown.
 */
export const SermonPlaylistPicker = ({
  containerWrapper,
  onClose,
  onSelect,
  onSelectWithoutPlaylist,
  playlists,
  visible,
}: {
  containerWrapper?: (dialog: ReactElement) => ReactNode
  onClose: () => void
  onSelect: (playlist: PlaylistData) => void
  onSelectWithoutPlaylist: () => void
  playlists: PlaylistData[]
  visible: boolean
}) => {
  const { currentTheme } = useTheme()
  const dialog = (
    <View style={styles.container}>
      <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
      <PressableButton style={styles.row} onPress={onSelectWithoutPlaylist}>
        <Text numberOfLines={1} style={[styles.rowTitle, { color: currentTheme.text }]}>
          {WITHOUT_PLAYLIST_TEXT}
        </Text>
      </PressableButton>
      {playlists.map(playlist => (
        <PressableButton key={playlist.id} style={styles.row} onPress={() => onSelect(playlist)}>
          <CoverImage
            uri={playlist.artwork}
            style={styles.artwork}
            blurhash={playlist.cover?.blurhash}
            imageWidth={playlist.cover?.imageWidth}
            imageHeight={playlist.cover?.imageHeight}
          />
          <Text numberOfLines={1} style={[styles.rowTitle, { color: currentTheme.text }]}>
            {playlist.title}
          </Text>
        </PressableButton>
      ))}
    </View>
  )

  return (
    <Modal visible={visible} onBackdropPress={onClose}>
      {containerWrapper === undefined ? dialog : containerWrapper(dialog)}
    </Modal>
  )
}

const styles = StyleSheet.create({
  artwork: {
    borderRadius: RADIUSES.low,
    height: TRACK_LIST_ITEM_SIZES.albumArtSize,
    width: TRACK_LIST_ITEM_SIZES.albumArtSize,
  },
  container: {
    minWidth: '100%',
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.medium,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  rowTitle: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    paddingBottom: INDENTS.medium,
  },
})
