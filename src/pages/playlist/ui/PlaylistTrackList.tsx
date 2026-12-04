import { forwardRef, type ReactElement, useCallback, useMemo } from 'react'
import {
  type ColorValue,
  type FlatList,
  type ListRenderItem,
  type ListRenderItemInfo,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native'
import { GestureDetector, type GestureType } from 'react-native-gesture-handler'
import Animated, { type SharedValue, type useAnimatedScrollHandler } from 'react-native-reanimated'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { PLAYLIST_LIST_TUNING, PLAYLIST_MAINTAIN_VISIBLE_POSITION } from './playlistListTuning'
import { PlaylistPullBlock } from './PlaylistPullBlock'
import { PlaylistPullFooterReserve } from './PlaylistPullFooterReserve'
import { PlaylistTrackSeparator } from './PlaylistTrackSeparator'
import { type TracksListData } from './usePlaylistNavigationOptions'

const DEFAULT_EMPTY_MESSAGE = 'Этот плейлист пустой'

export const PlaylistTrackList = forwardRef<
  FlatList<TracksListData[number]>,
  {
    /** Downward pull translation shared with the hero. */
    contentPull: SharedValue<number>
    data: TracksListData
    emptyMessage?: string
    /** Palette color for the empty message; defaults to the theme text. */
    emptyMessageColor?: ColorValue
    headerElement: ReactElement
    onScroll: ReturnType<typeof useAnimatedScrollHandler>
    /** Pull-to-reveal pan that must not be handed to the list while pulling. */
    pullGesture: GestureType
    renderItem: ListRenderItem<TracksListData[number]>
    /** Cover top reserve: the translation ceiling shared with the hero. */
    reserveHeight: number
    /** Palette separator color; falls back to the themed divider. */
    separatorColor?: ColorValue
    /** Playlist-only right margin so the divider stops on the content gutter. */
    separatorRightInset?: number
    style: StyleProp<ViewStyle>
  }
>(
  (
    {
      contentPull,
      data,
      emptyMessage = DEFAULT_EMPTY_MESSAGE,
      emptyMessageColor,
      headerElement,
      onScroll,
      pullGesture,
      renderItem,
      reserveHeight,
      separatorColor,
      separatorRightInset,
      style,
    },
    ref,
  ) => {
    const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()
    // Each row and its trailing hairline translate with the hero, so the list
    // never slides under it. The header (hero and pill host) stays outside these
    // wrappers: the hero translates itself and the pill keeps its own anchor.
    const renderPulledItem = useCallback(
      (info: ListRenderItemInfo<TracksListData[number]>) => (
        <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
          {renderItem(info)}
        </PlaylistPullBlock>
      ),
      [contentPull, renderItem, reserveHeight],
    )
    // FlatList needs a stable component identity: memoize the separator for the
    // palette color instead of recreating it on every render.
    const Separator = useMemo(
      () => () => (
        <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
          <PlaylistTrackSeparator color={separatorColor} rightInset={separatorRightInset} />
        </PlaylistPullBlock>
      ),
      [contentPull, reserveHeight, separatorColor, separatorRightInset],
    )

    return (
      <GestureDetector gesture={pullGesture}>
        <View style={styles.content}>
          <Animated.FlatList
            ref={ref}
            data={data}
            style={style}
            onScroll={onScroll}
            scrollEventThrottle={16}
            maintainVisibleContentPosition={PLAYLIST_MAINTAIN_VISIBLE_POSITION}
            {...PLAYLIST_LIST_TUNING}
            testID='playlist-track-list'
            renderItem={renderPulledItem}
            ItemSeparatorComponent={Separator}
            ListHeaderComponent={headerElement}
            keyExtractor={(item, index) => item.id || `playlist-track-${index}`}
            ListFooterComponent={
              <PlaylistPullFooterReserve contentPull={contentPull} reserveHeight={reserveHeight} />
            }
            ListEmptyComponent={
              <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
                <Text style={{ color: emptyMessageColor, marginHorizontal: 'auto' }}>
                  {emptyMessage}
                </Text>
              </PlaylistPullBlock>
            }
            contentContainerStyle={{
              paddingBottom: bottomChromeHeight + INDENTS.low,
              // The header is transparent, so the wide layout's floating top island
              // would cover the top of the artwork header; compact reserves nothing.
              paddingTop: topChromeHeight,
            }}
          />
        </View>
      </GestureDetector>
    )
  },
)
PlaylistTrackList.displayName = 'PlaylistTrackList'

const styles = StyleSheet.create({
  content: { flex: 1 },
})
