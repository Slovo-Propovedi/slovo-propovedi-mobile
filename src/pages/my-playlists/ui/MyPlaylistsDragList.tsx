import { type ReactElement, useCallback, useRef } from 'react'
import { type FlatList, StyleSheet, View } from 'react-native'
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist'
import { type LocalPlaylistData } from 'entities/playlist'
import { useThemedScrollThumbRef } from 'shared/lib/scrollbar-tint'
import { KeyboardInsetPadding, webScrollHostProps } from 'shared/ui'
import { FormFieldScrollProvider, useKeyboardFieldScroll } from 'shared/ui/form'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { useMyPlaylistsBarCollapse } from '../lib/useMyPlaylistsBarCollapse'
import { useMyPlaylistsDragFocus } from '../lib/useMyPlaylistsDragFocus'
import { MyPlaylistsRow } from './MyPlaylistsRow'

// Вертикальный список локальных плейлистов с drag-to-reorder. Вне режима
// редактирования drag выключен и тап навигирует; в режиме редактирования
// long-press тянет строку целиком, `onDragEnd` отдаёт итоговый порядок id наверх.
// `listHeader`/`listEmpty`/`listFooter` — слоты для формы оформления, пустого
// состояния и завершающей строки «Создать плейлист».
// Горизонтальный отступ контента задаётся здесь (`INDENTS.medium`) и покрывает
// и шапку с «Избранными», и drag-строки — карточки выровнены по одной вертикали
// с «Избранными» (раньше отступ несла только шапка). Нижний отступ резервирует
// место под мини-плеер и таб-бар (как `PlaylistTrackList`), чтобы последние
// строки не прятались за плавающим плеером — и в обычном режиме, и в режиме
// редактирования.
export const MyPlaylistsDragList = ({
  isDraggingEnabled,
  items,
  listEmpty,
  listFooter,
  listHeader,
  onDeleteItem,
  onDragEnd,
  onPressItem,
}: {
  isDraggingEnabled: boolean
  items: LocalPlaylistData[]
  listEmpty?: ReactElement
  listFooter?: ReactElement
  listHeader?: ReactElement
  onDeleteItem?: (playlistId: string) => void
  onDragEnd: (orderedIds: string[]) => void
  onPressItem: (playlist: LocalPlaylistData) => void
}) => {
  const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()
  const scrollThumbRef = useThemedScrollThumbRef()
  const listRef = useRef<FlatList<LocalPlaylistData> | null>(null)
  const setListRef = useCallback(
    (node: FlatList<LocalPlaylistData> | null) => {
      listRef.current = node
      scrollThumbRef(node)
    },
    [scrollThumbRef],
  )
  const { listProps, offsetRef, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)
  const handleScrollOffsetChange = useMyPlaylistsBarCollapse()
  const { containerProps, getRowFocus } = useMyPlaylistsDragFocus(items.length)

  return (
    <View {...containerProps} style={styles.listContainer}>
      <FormFieldScrollProvider value={scrollFieldIntoView}>
        <DraggableFlatList
          {...webScrollHostProps()}
          {...listProps}
          data={items}
          ref={setListRef}
          ListEmptyComponent={listEmpty}
          ListHeaderComponent={listHeader}
          containerStyle={styles.listContainer}
          keyExtractor={playlist => playlist.id}
          onDragEnd={({ data }) => onDragEnd(data.map(playlist => playlist.id))}
          ListFooterComponent={
            <>
              {listFooter}
              <KeyboardInsetPadding />
            </>
          }
          onScrollOffsetChange={offsetY => {
            offsetRef.current = offsetY
            handleScrollOffsetChange(offsetY)
          }}
          contentContainerStyle={{
            paddingBottom: bottomChromeHeight + INDENTS.low,
            paddingHorizontal: INDENTS.medium,
            // The nav header is transparent, so the wide layout's floating top
            // island would cover the first rows; compact reserves nothing.
            paddingTop: topChromeHeight,
          }}
          renderItem={({ drag, isActive, item }: RenderItemParams<LocalPlaylistData>) => (
            <MyPlaylistsRow
              drag={drag}
              item={item}
              isActive={isActive}
              onPress={() => onPressItem(item)}
              isDraggingEnabled={isDraggingEnabled}
              onDelete={onDeleteItem ? () => onDeleteItem(item.id) : undefined}
              listFocus={getRowFocus(items.findIndex(candidate => candidate.id === item.id))}
            />
          )}
        />
      </FormFieldScrollProvider>
    </View>
  )
}

const styles = StyleSheet.create({
  // DraggableFlatList renders its own wrapper without flex; on react-native-web
  // that wrapper sizes to content and the inner ScrollView never scrolls, so the
  // list tail gets clipped by body { overflow: hidden }.
  listContainer: {
    flex: 1,
  },
})
