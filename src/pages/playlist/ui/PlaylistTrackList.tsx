import { forwardRef, type ReactElement, useMemo } from 'react'
import {
  type ColorValue,
  type FlatList,
  type ListRenderItem,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native'
import { GestureDetector, type GestureType } from 'react-native-gesture-handler'
import Animated, { type useAnimatedScrollHandler } from 'react-native-reanimated'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { PlaylistTrackSeparator } from './PlaylistTrackSeparator'
import { type TracksListData } from './usePlaylistNavigationOptions'

const DEFAULT_EMPTY_MESSAGE = 'Этот плейлист пустой'

export const PlaylistTrackList = forwardRef<
  FlatList<TracksListData[number]>,
  {
    data: TracksListData
    emptyMessage?: string
    /** Palette color for the empty message; defaults to the theme text. */
    emptyMessageColor?: ColorValue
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
      data,
      emptyMessage = DEFAULT_EMPTY_MESSAGE,
      emptyMessageColor,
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
        {/* The pull is measurement-only: the list is never translated, so the
            content stays put while the gesture decides whether to reveal. */}
        <View style={styles.content}>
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
            ListEmptyComponent={
              <Text style={{ color: emptyMessageColor, marginHorizontal: 'auto' }}>
                {emptyMessage}
              </Text>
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
