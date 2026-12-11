import { act, fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { PlaylistInlineList } from './PlaylistInlineList'

const mockPlayNewSermon = jest.fn()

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
  const { Pressable, Text } = jest.requireActual('react-native')

  return {
    TRACK_LIST_ITEM_SIZES: jest.requireActual('entities/track-list').TRACK_LIST_ITEM_SIZES,
    TracksListItem: ({ onPress, title }: { onPress: () => void; title: string }) => (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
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

const renderList = () =>
  renderWithProviders(
    <PlaylistInlineList currentAudioId='s2' playlist={PLAYLIST} onAddToPlaylist={jest.fn()} />,
  )

describe('<PlaylistInlineList>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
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

    const { getByText } = await renderWithProviders(
      <PlaylistInlineList currentAudioId='s2' playlist={unplayable} />,
    )

    await act(async () => {
      fireEvent.press(getByText('Sermon s1'))
    })

    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })
})
