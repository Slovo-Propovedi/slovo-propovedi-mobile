import { act, fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { PlaylistInlineList } from './PlaylistInlineList'
import { playlistInlineListContent } from './PlaylistInlineView.styles'

const mockPlayNewSermon = jest.fn()
const mockScrollToCurrent = jest.fn()

jest.mock('./usePlaylistInlineScroll', () => ({
  usePlaylistInlineScroll: () => ({
    handleDragEnd: jest.fn(),
    handleDragStart: jest.fn(),
    handleMomentumEnd: jest.fn(),
    handleMomentumStart: jest.fn(),
    handleScrollToIndexFailed: jest.fn(),
    scrollToCurrent: mockScrollToCurrent,
  }),
}))

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return {
    currentAudioAtom: atom(null, 'mockCurrentAudioAtom'),
    isPlayingAtom: atom(false, 'mockIsPlayingAtom'),
    usePlayNewSermon: () => mockPlayNewSermon,
  }
})

jest.mock('entities/offline-cache', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  const cacheState = {
    isCached: false,
    isCacheDisabled: false,
    isDownloading: false,
    isQueued: false,
    isSermonCachingEnabled: true,
    progressValue: -1,
    toggleCache: jest.fn(),
    visualState: 'cloud',
  }

  return {
    cacheUpdateTriggerAtom: atom(0, 'mockCacheUpdateTriggerAtom'),
    useTrackItemCache: () => cacheState,
  }
})

jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: jest.fn(() => []),
  useHistoryProgress: () => undefined,
  useHistoryProgressMap: () => new Map<string, number>(),
  useHistorySermonIds: () => new Set<string>(),
}))

jest.mock('entities/track-list', () => {
  const { Pressable, Text: MockText } = jest.requireActual('react-native')

  return {
    TRACK_LIST_ITEM_SIZES: jest.requireActual('entities/track-list').TRACK_LIST_ITEM_SIZES,
    TracksListItem: ({ onPress, title }: { onPress: () => void; title: string }) => (
      <Pressable onPress={onPress}>
        <MockText>{title}</MockText>
      </Pressable>
    ),
  }
})

const makeSermon = (id: string): SermonData => ({
  artist: 'Author',
  artwork: null,
  audioUrl: `https://example.com/${id}.mp3`,
  id,
  title: `Sermon ${id}`,
})

const SERMONS = [makeSermon('s1'), makeSermon('s2'), makeSermon('s3')]

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: SERMONS,
  title: 'Плейлист',
}

const COMPACT_HEADER_TEXT = 'compact-header'
const STICKY_HEADER_TEXT = 'sticky-header'

const ListHarness = ({
  isListSettled,
  onScrollY,
  playlist,
}: {
  isListSettled?: boolean
  onScrollY?: (scrollY: SharedValue<number>) => void
  playlist: PlaylistData
}) => {
  const scrollY = useSharedValue(0)
  onScrollY?.(scrollY)

  return (
    <PlaylistInlineList
      scrollY={scrollY}
      currentAudioId='s2'
      playlist={playlist}
      onAddToPlaylist={jest.fn()}
      isListSettled={isListSettled}
      listHeader={<Text>{COMPACT_HEADER_TEXT}</Text>}
      stickyHeader={<Text>{STICKY_HEADER_TEXT}</Text>}
    />
  )
}

const renderListWith = (
  playlist: PlaylistData,
  onScrollY?: (scrollY: SharedValue<number>) => void,
) => renderWithProviders(<ListHarness playlist={playlist} onScrollY={onScrollY} />)

const renderList = () => renderListWith(PLAYLIST)

const getScrollView = () =>
  screen.root?.queryAll(node => Array.isArray(node.props.stickyHeaderIndices))[0]

const fireListLayout = async () => {
  const list = screen.root?.queryAll(
    instance => typeof instance.props.onLayout === 'function' && instance.props.onScroll,
  )[0]
  if (!list) throw new Error('the list layout handler was not found')

  await act(async () => {
    list.props.onLayout({ nativeEvent: { layout: { height: 480 } } })
  })
}

describe('<PlaylistInlineList>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('reports the live list offset to the shared scroll value', async () => {
    const handlerSpy = jest.spyOn(Reanimated, 'useAnimatedScrollHandler')
    const scrollRef: { current: null | SharedValue<number> } = { current: null }

    await renderListWith(PLAYLIST, scrollY => {
      scrollRef.current = scrollY
    })

    const handler = handlerSpy.mock.calls[0]?.[0] as {
      onScroll: (event: { contentOffset: { y: number } }) => void
    }

    await act(async () => {
      handler.onScroll({ contentOffset: { y: 120 } })
    })

    if (!scrollRef.current) throw new Error('scroll value was not exposed')
    expect(scrollRef.current.value).toBe(120)
  })

  test('renders the compact cover as the list header and the playlist header as the sticky item', async () => {
    const { getByText } = await renderList()

    expect(getByText(COMPACT_HEADER_TEXT)).toBeTruthy()
    expect(getByText(STICKY_HEADER_TEXT)).toBeTruthy()
  })

  test('marks the playlist header cell sticky, never the compact cover', async () => {
    await renderList()

    expect(getScrollView()?.props.stickyHeaderIndices).toEqual([1])
  })

  test('renders a borderless list without separators or a top hairline', async () => {
    await renderList()

    const dividerNodes = screen.root?.queryAll(instance => {
      const style = StyleSheet.flatten(instance.props.style)

      return style?.height === 1 && style?.marginVertical !== undefined
    })
    const hairlineNodes = screen.root?.queryAll(
      instance =>
        StyleSheet.flatten(instance.props.style)?.borderTopWidth === StyleSheet.hairlineWidth,
    )

    expect(dividerNodes).toHaveLength(0)
    expect(hairlineNodes).toHaveLength(0)
  })

  test('keeps the list content free of a reserved top block', () => {
    expect(playlistInlineListContent).toEqual(
      expect.objectContaining({ paddingBottom: expect.any(Number) }),
    )
    expect(playlistInlineListContent).not.toHaveProperty('paddingTop')
    expect(playlistInlineListContent).not.toHaveProperty('paddingLeft')
    expect(playlistInlineListContent).not.toHaveProperty('paddingRight')
  })

  test('renders every playlist sermon as a row', async () => {
    const { getByText } = await renderList()

    SERMONS.forEach(sermon => expect(getByText(sermon.title)).toBeTruthy())
  })

  test('plays the pressed sermon and keeps the list mounted', async () => {
    const { getByText, queryByText } = await renderList()

    await act(async () => {
      fireEvent.press(getByText(SERMONS[1].title))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({ playlist: PLAYLIST, sermon: SERMONS[1] })
    expect(queryByText(SERMONS[0].title)).toBeTruthy()
  })

  test('does not play a sermon without audio', async () => {
    const unplayable: PlaylistData = {
      ...PLAYLIST,
      sermons: [{ ...makeSermon('s1'), audioUrl: null }],
    }

    const { getByText } = await renderListWith(unplayable)

    await act(async () => {
      fireEvent.press(getByText('Sermon s1'))
    })

    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })
})

describe('<PlaylistInlineList> auto-scroll gating', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('does not jump to the current row while the morph is in flight', async () => {
    await renderWithProviders(<ListHarness playlist={PLAYLIST} isListSettled={false} />)

    await fireListLayout()

    expect(mockScrollToCurrent).not.toHaveBeenCalled()
  })

  test('fires the auto-scroll once the morph settles after a mid-flight layout', async () => {
    const view = await renderWithProviders(
      <ListHarness playlist={PLAYLIST} isListSettled={false} />,
    )

    await fireListLayout()
    expect(mockScrollToCurrent).not.toHaveBeenCalled()

    await act(async () => {
      view.rerender(<ListHarness isListSettled playlist={PLAYLIST} />)
    })

    expect(mockScrollToCurrent).toHaveBeenCalledTimes(1)
  })

  test('fires the auto-scroll on layout when the queue is already open (settled at mount)', async () => {
    await renderWithProviders(<ListHarness isListSettled playlist={PLAYLIST} />)

    await fireListLayout()

    expect(mockScrollToCurrent).toHaveBeenCalledTimes(1)
  })

  test('keeps the auto-scroll to a single fire per mount', async () => {
    await renderWithProviders(<ListHarness isListSettled playlist={PLAYLIST} />)

    await fireListLayout()
    await fireListLayout()

    expect(mockScrollToCurrent).toHaveBeenCalledTimes(1)
  })
})
