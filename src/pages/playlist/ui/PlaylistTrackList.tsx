import { forwardRef, type ReactElement, useMemo } from 'react'
import {
  type ColorValue,
  type FlatList,
  type ListRenderItem,
  type StyleProp,
  StyleSheet,
  Text,
  type ViewStyle,
} from 'react-native'
import { GestureDetector, type GestureType } from 'react-native-gesture-handler'
import Animated, {
  type SharedValue,
  type useAnimatedScrollHandler,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { PlaylistTrackSeparator } from './PlaylistTrackSeparator'
import { type TracksListData } from './usePlaylistNavigationOptions'

const DEFAULT_EMPTY_MESSAGE = 'Этот плейлист пустой'

export const PlaylistTrackList = forwardRef<
  FlatList<TracksListData[number]>,
  {
    /** Downward content translation (dp) while the user pulls at the top. */
    contentPull: SharedValue<number>
    data: TracksListData
    emptyMessage?: string
    headerElement: ReactElement
    onScroll: ReturnType<typeof useAnimatedScrollHandler>
    /** Pull-to-reveal pan that must not be handed to the list while pulling. */
    pullGesture: GestureType
    renderItem: ListRenderItem<TracksListData[number]>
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
      headerElement,
      onScroll,
      pullGesture,
      renderItem,
      separatorColor,
      separatorRightInset,
      style,
    },
    ref,
  ) => {
    const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()
    // The yield is a wrapper transform, not a scroll offset: the list keeps its
    // real `scrollY` (bar collapse, pinning) while the content visibly resists.
    const pullStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: contentPull.value }],
    }))
    // FlatList needs a stable component identity: memoize the separator for the
    // palette color instead of recreating it on every render.
    const Separator = useMemo(
      () => () => (
        <PlaylistTrackSeparator color={separatorColor} rightInset={separatorRightInset} />
      ),
      [separatorColor, separatorRightInset],
    )

    return (
      <GestureDetector gesture={pullGesture}>
        <Animated.View style={[styles.yieldedContent, pullStyle]}>
          <Animated.FlatList
            ref={ref}
            data={data}
            style={style}
            onScroll={onScroll}
            renderItem={renderItem}
            scrollEventThrottle={16}
            ItemSeparatorComponent={Separator}
            ListHeaderComponent={headerElement}
            keyExtractor={item => item.id ?? ''}
            ListEmptyComponent={<Text style={{ marginHorizontal: 'auto' }}>{emptyMessage}</Text>}
            contentContainerStyle={{
              paddingBottom: bottomChromeHeight + INDENTS.low,
              // The header is transparent, so the wide layout's floating top island
              // would cover the top of the artwork header; compact reserves nothing.
              paddingTop: topChromeHeight,
            }}
          />
        </Animated.View>
      </GestureDetector>
    )
  },
)
PlaylistTrackList.displayName = 'PlaylistTrackList'

const styles = StyleSheet.create({
  yieldedContent: { flex: 1 },
})
