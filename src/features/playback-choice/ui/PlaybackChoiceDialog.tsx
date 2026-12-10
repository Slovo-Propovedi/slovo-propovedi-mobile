import { FlatList, StyleSheet, Text, View } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { Modal } from 'shared/ui/modal'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { PlaybackChoiceRow } from './PlaybackChoiceRow'

const TITLE = 'Где воспроизвести проповедь?'
const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'
const OFFLINE_OPTION_TEXT = 'Все офлайн-проповеди'
const MAX_LIST_HEIGHT = 360

const isOriginCandidate = (playlistId: string, originPlaylistId: null | string | undefined) =>
  originPlaylistId != null && playlistId === originPlaylistId

/**
 * Chooser shown when a sermon belongs to one or more playlists. The first row
 * plays the sermon without a playlist; when an offline collection is provided,
 * the next row plays the whole offline set; the following rows are the real
 * playlists holding the sermon. Backdrop closes without starting anything.
 *
 * Special rows are highlighted and captioned independently: the candidate with
 * `originPlaylistId` shows `originLabel`, and the offline collection shows
 * `offlineLabel`. An origin missing from the candidates (for example a
 * synthetic single-sermon snapshot) simply stays unhighlighted.
 * @param root0 - Dialog props.
 * @param root0.candidates - Real playlists containing the sermon.
 * @param root0.offlineLabel - Caption for the highlighted offline collection row.
 * @param root0.offlinePlaylist - Optional pseudo-playlist of all offline sermons.
 * @param root0.onClose - Dismiss without playing.
 * @param root0.onPlayWithoutPlaylist - Play without a playlist context.
 * @param root0.onSelect - Play in the chosen playlist.
 * @param root0.originLabel - Caption for the playback-origin candidate.
 * @param root0.originPlaylistId - Id of the playback-origin candidate, if shown.
 * @param root0.visible - Whether the chooser is shown.
 */
export const PlaybackChoiceDialog = ({
  candidates,
  offlineLabel,
  offlinePlaylist,
  onClose,
  onPlayWithoutPlaylist,
  onSelect,
  originLabel,
  originPlaylistId,
  visible,
}: {
  candidates: PlaylistData[]
  offlineLabel?: string
  offlinePlaylist?: PlaylistData
  onClose: () => void
  onPlayWithoutPlaylist: () => void
  onSelect: (playlist: PlaylistData) => void
  originLabel?: string
  originPlaylistId?: null | string
  visible: boolean
}) => {
  const { currentTheme } = useTheme()

  return (
    <Modal visible={visible} onBackdropPress={onClose}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
        <FlatList
          data={candidates}
          style={styles.list}
          keyExtractor={item => item.id}
          renderItem={({ item }) => {
            const isOrigin = isOriginCandidate(item.id, originPlaylistId)

            return (
              <PlaybackChoiceRow
                playlist={item}
                highlighted={isOrigin}
                onSelect={() => onSelect(item)}
                caption={isOrigin ? originLabel : undefined}
              />
            )
          }}
          ListHeaderComponent={
            <>
              <PressableButton style={styles.plainRow} onPress={onPlayWithoutPlaylist}>
                <Text
                  numberOfLines={1}
                  style={[styles.plainRowTitle, { color: currentTheme.text }]}
                >
                  {WITHOUT_PLAYLIST_TEXT}
                </Text>
              </PressableButton>
              {offlinePlaylist ? (
                <PlaybackChoiceRow
                  caption={offlineLabel}
                  highlighted={offlineLabel !== undefined}
                  onSelect={() => onSelect(offlinePlaylist)}
                  playlist={{ ...offlinePlaylist, title: OFFLINE_OPTION_TEXT }}
                />
              ) : null}
            </>
          }
        />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    minWidth: '100%',
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.medium,
  },
  list: {
    maxHeight: MAX_LIST_HEIGHT,
  },
  plainRow: {
    paddingVertical: INDENTS.middle,
  },
  plainRowTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    paddingBottom: INDENTS.medium,
  },
})
