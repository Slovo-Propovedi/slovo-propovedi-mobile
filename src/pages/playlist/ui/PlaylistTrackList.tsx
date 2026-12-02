import { forwardRef, type ReactElement } from 'react'
import {
  type FlatList,
  type ListRenderItem,
  type StyleProp,
  Text,
  type ViewStyle,
} from 'react-native'
import Animated, { type useAnimatedScrollHandler } from 'react-native-reanimated'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { type TracksListData } from './usePlaylistNavigationOptions'

const DEFAULT_EMPTY_MESSAGE = 'Этот плейлист пустой'

export const PlaylistTrackList = forwardRef<
  FlatList<TracksListData[number]>,
  {
    data: TracksListData
    emptyMessage?: string
    headerElement: ReactElement
    ItemSeparatorComponent: React.ComponentType
    onScroll: ReturnType<typeof useAnimatedScrollHandler>
    renderItem: ListRenderItem<TracksListData[number]>
    style: StyleProp<ViewStyle>
  }
>(
  (
    {
      data,
      emptyMessage = DEFAULT_EMPTY_MESSAGE,
      headerElement,
      ItemSeparatorComponent,
      onScroll,
      renderItem,
      style,
    },
    ref,
  ) => {
    const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()

    return (
      <Animated.FlatList
        ref={ref}
        data={data}
        style={style}
        onScroll={onScroll}
        renderItem={renderItem}
        scrollEventThrottle={16}
        ListHeaderComponent={headerElement}
        keyExtractor={item => item.id ?? ''}
        ItemSeparatorComponent={ItemSeparatorComponent}
        ListEmptyComponent={<Text style={{ marginHorizontal: 'auto' }}>{emptyMessage}</Text>}
        contentContainerStyle={{
          paddingBottom: bottomChromeHeight + INDENTS.low,
          // The header is transparent, so the wide layout's floating top island
          // would cover the top of the artwork header; compact reserves nothing.
          paddingTop: topChromeHeight,
        }}
      />
    )
  },
)
PlaylistTrackList.displayName = 'PlaylistTrackList'
