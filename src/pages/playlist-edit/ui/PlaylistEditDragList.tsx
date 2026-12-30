import { type ReactNode } from 'react'
import { View } from 'react-native'
import DraggableFlatList from 'react-native-draggable-flatlist'
import { type SermonShape } from 'shared/model'
import { EmptyState, KeyboardInsetPadding, ListFocusContainer, webScrollHostProps } from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { usePlaylistEditContainerKeyDown } from '../lib/usePlaylistEditContainerKeyDown'
import { usePlaylistEditDrag } from '../lib/usePlaylistEditDrag'
import {
  PLAYLIST_EDIT_HANDLE_STOP,
  PLAYLIST_EDIT_STOPS_PER_ROW,
  usePlaylistEditDragFocus,
} from '../lib/usePlaylistEditDragFocus'
import { usePlaylistEditRowContextValue } from '../lib/usePlaylistEditRowContextValue'
import { PlaylistEditHintChip } from './PlaylistEditHintChip'
import { PlaylistEditRowContext } from './PlaylistEditRowContext'
import { styles } from './styles'
import { usePlaylistEditItemRenderer } from './usePlaylistEditItemRenderer'

const EMPTY_MESSAGE = 'В плейлисте пока нет проповедей'

/**
 * Sermon drag list of the playlist-edit screen: shared roving/D-pad focus,
 * keyboard drag mode, per-row delete and the drag-mode hint chip.
 * @param params - Ordered sermons, callbacks and the list header node.
 * @param params.header - List header (title field and sermon count).
 * @param params.onRemoveSermon - Requests removing one sermon (opens confirm).
 * @param params.onReorder - Same reorder callback the pointer drag calls.
 * @param params.sermons - Ordered sermons of the playlist.
 */
export const PlaylistEditDragList = ({
  header,
  onRemoveSermon,
  onReorder,
  sermons,
}: {
  header: ReactNode
  onRemoveSermon: (sermon: SermonShape) => void
  onReorder: (next: SermonShape[]) => void
  sermons: SermonShape[]
}) => {
  const {
    containerProps,
    focusedIndex,
    focusKey,
    getRowFocus,
    handleListLayout,
    handleScrollToIndexFailed,
    isEntered,
    listFocusModel,
    listRef,
    listViewport,
    setListRef,
  } = usePlaylistEditDragFocus(sermons.length)
  const { listProps, offsetRef, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)
  const { dragModeId, enterDragMode, exitDragMode, handleDragKey, toggleDragMode } =
    usePlaylistEditDrag({ listFocusModel, onReorder, sermons })
  const renderItem = usePlaylistEditItemRenderer()
  const rowContextValue = usePlaylistEditRowContextValue({
    dragModeId,
    exitDragMode,
    focusKey,
    getRowFocus,
    onRemoveSermon,
    sermons,
    toggleDragMode,
  })
  const isHandleFocused =
    isEntered && focusedIndex % PLAYLIST_EDIT_STOPS_PER_ROW === PLAYLIST_EDIT_HANDLE_STOP
  const handleContainerKeyDown = usePlaylistEditContainerKeyDown({
    enterDragMode,
    focusedIndex,
    handleDragKey,
    isHandleFocused,
    onRovingKeyDown: containerProps.onKeyDown,
    sermons,
  })

  return (
    <PlaylistEditRowContext.Provider value={rowContextValue}>
      <ListFocusContainer
        style={styles.list}
        viewport={listViewport}
        bindings={{ ...containerProps, onKeyDown: handleContainerKeyDown }}
      >
        <FormFieldScrollProvider value={scrollFieldIntoView}>
          <DraggableFlatList
            {...webScrollHostProps()}
            {...listProps}
            data={sermons}
            ref={setListRef}
            renderItem={renderItem}
            onLayout={handleListLayout}
            containerStyle={styles.list}
            keyExtractor={sermon => sermon.id}
            onDragEnd={({ data }) => onReorder(data)}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={<View>{header}</View>}
            ListFooterComponent={<KeyboardInsetPadding />}
            onScrollToIndexFailed={handleScrollToIndexFailed}
            ListEmptyComponent={<EmptyState message={EMPTY_MESSAGE} />}
            onScrollOffsetChange={offset => {
              offsetRef.current = offset
            }}
          />
        </FormFieldScrollProvider>
        <PlaylistEditHintChip
          isEntered={isEntered}
          dragModeId={dragModeId}
          focusedIndex={focusedIndex}
          listFocusModel={listFocusModel}
        />
      </ListFocusContainer>
    </PlaylistEditRowContext.Provider>
  )
}
