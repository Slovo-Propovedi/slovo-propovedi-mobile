import { type ReactElement, type ReactNode, useRef } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list/@x/playlist'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { ModalHeader, PlaylistOffAvatar } from 'shared/ui'
import { Modal } from 'shared/ui/modal'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme, withAlpha } from 'shared/ui/theme'
import { type PlaylistData } from '../lib/playlistDataSchema'
import { PlaylistRowArtwork } from './PlaylistRowArtwork'

const TITLE = 'Выберите плейлист'
const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'
const ARTWORK_SIZE = TRACK_LIST_ITEM_SIZES.albumArtSize
const FOCUSED_ROW_ALPHA = 0.12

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
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  const { containerProps, getRowFocus } = useListFocusRows({
    elementCount: playlists.length + 1,
    elementsPerRow: 1,
    enableSheetChain: true,
    listRef,
  })
  const withoutPlaylistFocus = getRowFocus(0)
  const rowFocusStyle = (highlighted: boolean | undefined) =>
    highlighted === true && { backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA) }
  const dialog = (
    <View {...containerProps} style={styles.container}>
      <ModalHeader isFlush title={TITLE} onClose={onClose} style={styles.header} />
      <PressableButton
        onPress={onSelectWithoutPlaylist}
        ref={withoutPlaylistFocus?.rowRef}
        onBlur={withoutPlaylistFocus?.onBlur}
        onFocus={withoutPlaylistFocus?.onFocus}
        tabIndex={withoutPlaylistFocus?.tabIndex}
        style={[styles.row, rowFocusStyle(withoutPlaylistFocus?.highlighted)]}
      >
        <PlaylistOffAvatar size={ARTWORK_SIZE} />
        <Text numberOfLines={1} style={[styles.rowTitle, { color: currentTheme.text }]}>
          {WITHOUT_PLAYLIST_TEXT}
        </Text>
      </PressableButton>
      {playlists.map((playlist, index) => {
        const listFocus = getRowFocus(index + 1)

        return (
          <PressableButton
            key={playlist.id}
            ref={listFocus?.rowRef}
            onBlur={listFocus?.onBlur}
            onFocus={listFocus?.onFocus}
            tabIndex={listFocus?.tabIndex}
            onPress={() => onSelect(playlist)}
            style={[styles.row, rowFocusStyle(listFocus?.highlighted)]}
          >
            <PlaylistRowArtwork playlist={playlist} size={ARTWORK_SIZE} />
            <Text numberOfLines={1} style={[styles.rowTitle, { color: currentTheme.text }]}>
              {playlist.title}
            </Text>
          </PressableButton>
        )
      })}
    </View>
  )

  return (
    <Modal visible={visible} onBackdropPress={onClose}>
      {containerWrapper === undefined ? dialog : containerWrapper(dialog)}
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    minWidth: MODAL_MIN_WIDTH,
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.medium,
  },
  header: { paddingTop: 0 },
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
})
