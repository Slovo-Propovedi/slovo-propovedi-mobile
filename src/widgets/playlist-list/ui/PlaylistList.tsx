import { StatusBar, type StatusBarStyle } from 'expo-status-bar'
import { forwardRef, type ReactElement, useRef } from 'react'
import { type FlatList, StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { markListFocusExcluded } from 'shared/lib/list-navigation'
import { ListFocusContainer, ListFocusHintChip } from 'shared/ui'
import { useCollapsingNavbarDriver } from 'shared/ui/collapsing-navbar-driver'
import { useScreenChromePadding } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { webScrollHostProps } from 'shared/ui/webFocusOutline'
import { TITLE_TOP_GAP, useCollapsingHeader } from '../lib/useCollapsingHeader'
import { usePlaylistListFocus } from '../lib/usePlaylistListFocus'
import { usePlaylistListViewport } from '../lib/usePlaylistListViewport'
import { type PlaylistListItemData } from '../model'
import { PlaylistListItem } from './PlaylistListItem'
import { PlaylistListSeparator } from './PlaylistListSeparator'

const INITIAL_NUM_TO_RENDER = 12
const EMPTY_TEXT = 'Нет плейлистов'

interface PlaylistListProps {
  listFooter?: ReactElement
  onPressPlaylist: (item: PlaylistListItemData) => void
  playlists: PlaylistListItemData[]
  title: string
}

// Список плейлистов со схлопывающимся контентным заголовком — общее тело
// серверного списка секции и просмотрового режима «Мои плейлисты». Нативная
// шапка прозрачна, поэтому заголовок является первым элементом списка и
// передаётся драйверу навбара (появляется при скролле). Нижний контентный
// отступ резервирует место под плавающий мини-плеер и таб-бар.
export const PlaylistList = forwardRef<FlatList<PlaylistListItemData>, PlaylistListProps>(
  ({ listFooter, onPressPlaylist, playlists, title }, forwardedRef) => {
    const { currentTheme, isLight } = useTheme()
    const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()
    const {
      darkenStart,
      headerHeight,
      onTitleLayout,
      scrollHandler,
      scrollY,
      titleAppearThreshold,
    } = useCollapsingHeader()

    useCollapsingNavbarDriver({ darkenStart, scrollY, threshold: titleAppearThreshold, title })

    const listRef = useRef<FlatList<PlaylistListItemData>>(null)
    // FlatList refs cannot be merged by spread: keep the local handle for the
    // focus scroll while still exposing the list to the owner.
    const setListRef = useMergedRef(listRef, forwardedRef)

    // Each playlist row is a single roving stop: no per-row menu button.
    const {
      containerProps,
      getRowFocus,
      handleScrollToIndexFailed,
      listFocusModel,
      listScrollEnabled,
    } = usePlaylistListFocus({ elementCount: playlists.length, listRef })
    const { handleHeaderLayout, onLayout, viewport } = usePlaylistListViewport(headerHeight)

    const statusBarStyle: StatusBarStyle = isLight ? 'dark' : 'light'

    return (
      <ListFocusContainer
        viewport={viewport}
        bindings={containerProps}
        style={[styles.container, { backgroundColor: currentTheme.background }]}
      >
        <StatusBar style={statusBarStyle} />
        <Animated.FlatList
          {...webScrollHostProps()}
          ref={setListRef}
          data={playlists}
          onLayout={onLayout}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          keyExtractor={item => item.id}
          scrollEnabled={listScrollEnabled}
          initialNumToRender={INITIAL_NUM_TO_RENDER}
          ItemSeparatorComponent={PlaylistListSeparator}
          onScrollToIndexFailed={handleScrollToIndexFailed}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: currentTheme.textMuted }]}>{EMPTY_TEXT}</Text>
          }
          contentContainerStyle={{
            paddingBottom: bottomChromeHeight + INDENTS.low,
            paddingTop: headerHeight + TITLE_TOP_GAP,
          }}
          // The footer is a standalone tab stop outside the roving list: exclude it
          // from the list region so row keys and Tab boundaries skip it.
          ListFooterComponent={
            listFooter === undefined ? undefined : (
              <View ref={markListFocusExcluded}>{listFooter}</View>
            )
          }
          renderItem={({ index, item }) => (
            <PlaylistListItem
              item={item}
              listFocus={getRowFocus(index)}
              onPress={() => onPressPlaylist(item)}
            />
          )}
          ListHeaderComponent={
            <View onLayout={handleHeaderLayout}>
              <View onLayout={onTitleLayout} style={styles.titleContainer}>
                <Text style={[styles.title, { color: currentTheme.text }]}>{title}</Text>
              </View>
              {/* Full-bleed rule between the content title and the first card. */}
              <View style={[styles.topHairline, { borderTopColor: currentTheme.surface }]} />
            </View>
          }
        />
        <ListFocusHintChip model={listFocusModel} topInset={topChromeHeight + INDENTS.low} />
      </ListFocusContainer>
    )
  },
)
PlaylistList.displayName = 'PlaylistList'

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyText: { fontSize: FONT_SIZES.md, marginHorizontal: 'auto', marginTop: INDENTS.high },
  title: { fontSize: FONT_SIZES.h1 },
  titleContainer: { alignItems: 'center', paddingBottom: INDENTS.high },
  topHairline: { borderTopWidth: StyleSheet.hairlineWidth },
})
