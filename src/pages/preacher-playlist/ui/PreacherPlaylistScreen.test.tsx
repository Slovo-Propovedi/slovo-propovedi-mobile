import { act, fireEvent, screen } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { buildPreacherPlaylistShareUrl } from '../lib/buildPreacherPlaylistShareUrl'
import { PreacherPlaylistScreen } from './PreacherPlaylistScreen'

const mockParams: { artist?: string; preacher?: string } = {}
const PREACHER_ID = '0190f3f0-5b7c-7a2d-8d0e-1c2b3a4d5e6f'
const mockSetOptions = jest.fn()
const mockUseScreenTransitionTracking = jest.fn()
const mockOpenAddAllToPlaylist = jest.fn()
const mockOpenAddToPlaylist = jest.fn()
const mockPlayNewSermon = jest.fn()
const mockSource = jest.fn()

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ setOptions: mockSetOptions }),
  usePathname: () => '/listen/preacher-playlist',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), setParams: jest.fn() }),
}))

jest.mock('expo-router/react-navigation', () => ({
  useHeaderHeight: () => 100,
}))

jest.mock('shared/routing', () => ({
  ...jest.requireActual('shared/routing'),
  useScreenTransitionTracking: () => mockUseScreenTransitionTracking(),
}))

jest.mock('../lib/usePreacherPlaylistSource', () => ({
  usePreacherPlaylistSource: (...args: unknown[]) => mockSource(...args),
}))

// The header actions island stands in for the full playlist menu stack: the
// screen test only needs to see which share URL builder it receives.
jest.mock('../../playlist/ui/PlaylistActionsIsland', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    PlaylistActionsIsland: ({
      buildShareUrl,
      playlist,
    }: {
      buildShareUrl?: (playlist: { title: string }) => string
      playlist: { title: string }
    }) => <Text>{`SHARE_URL:${buildShareUrl ? buildShareUrl(playlist) : 'none'}`}</Text>,
  }
})

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    currentAudioAtom: atom(null, 'testCurrentAudioAtom'),
    currentPlaylistAtom: atom(null, 'testCurrentPlaylistAtom'),
    durationAtom: atom(0, 'testDurationAtom'),
    isPlayingAtom: atom(false, 'testIsPlayingAtom'),
    positionAtom: atom(0, 'testPositionAtom'),
    resetPlaybackAction: jest.fn(),
    usePlayNewSermon: () => mockPlayNewSermon,
  }
})

jest.mock('entities/listening-history', () => {
  const actual = jest.requireActual('entities/listening-history')
  return {
    ...actual,
    buildHistoryMenuActions: jest.fn(() => []),
    flushHistoryProgressAction: jest.fn(),
    useHistoryProgressMap: jest.fn(() => new Map()),
    useHistorySermonIds: jest.fn(() => new Set()),
  }
})

jest.mock('entities/offline-cache', () => {
  const actual = jest.requireActual('entities/offline-cache')
  return {
    ...actual,
    audioCacheService: {
      ...actual.audioCacheService,
      isCached: jest.fn().mockResolvedValue(false),
    },
    useTrackItemCache: jest.fn(() => ({
      isCached: false,
      isCacheDisabled: false,
      isDownloading: false,
      isQueued: false,
      isSermonCachingEnabled: true,
      progressValue: -1,
      toggleCache: jest.fn(),
      visualState: 'cloud',
    })),
  }
})

jest.mock('entities/track-list', () => {
  const { Pressable, Text, View } = jest.requireActual('react-native')
  return {
    createTracksListStyles: () => ({
      container: {},
      divider: { height: 1, marginLeft: 86, marginRight: 0 },
    }),
    TRACK_LIST_ITEM_SIZES: { albumArtSize: 48 },
    TracksListItem: ({ onPress, title }: { onPress?: () => void; title: string }) => (
      <Pressable onPress={onPress} testID={`track-${title}`}>
        <Text>{title}</Text>
      </Pressable>
    ),
    TracksListSkeleton: ({ rowCount = 6 }: { rowCount?: number }) => (
      <View testID='tracks-list-skeleton'>
        {Array.from({ length: rowCount }, (_, index) => (
          <View key={index} testID='tracks-list-item-skeleton' />
        ))}
      </View>
    ),
  }
})

jest.mock('features/add-to-playlist', () => ({
  useAddToPlaylistModal: () => ({
    modal: null,
    openAddAllToPlaylist: mockOpenAddAllToPlaylist,
    openAddToPlaylist: mockOpenAddToPlaylist,
  }),
}))

jest.mock('features/onboarding', () => {
  const actual = jest.requireActual('features/onboarding')
  const { Text } = jest.requireActual('react-native')
  return {
    ...actual,
    OnboardingTarget: ({ children, id }: { children: React.ReactNode; id?: string }) => (
      <>
        {id === undefined ? null : <Text>{`ONBOARDING_TARGET:${id}`}</Text>}
        {children}
      </>
    ),
    useTourActionRegistrar: jest.fn(),
  }
})

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')
  return { LinearGradient: (props: Record<string, unknown>) => <View {...props} /> }
})

const LIST_TEST_ID = 'playlist-track-list'
const ARTIST = 'Вовк Андрей Александрович'
const INVALID_ARTIST_MESSAGE = 'Проповедник не найден'
const HERO_PLAY_LABEL = 'Слушать плейлист'
const HERO_SCROLL_LABEL = 'Показать список проповедей'
const SUMMARY_TEXT = '2 проповеди, 1 час'
const PREACHERS_TITLE = 'Проповедники в этом плейлисте'

const SERMON_1: SermonData = {
  artist: ARTIST,
  artwork: null,
  audioUrl: 'https://example.com/1.mp3',
  durationSeconds: 1800,
  id: 'sermon-1',
  title: 'Первая проповедь',
}

const SERMON_2: SermonData = {
  artist: ARTIST,
  artwork: null,
  audioUrl: 'https://example.com/2.mp3',
  durationSeconds: 1800,
  id: 'sermon-2',
  title: 'Вторая проповедь',
}

const buildPlaylist = (sermons: SermonData[] = [SERMON_1, SERMON_2]): PlaylistData => ({
  artwork: null,
  id: `preacher:${ARTIST}`,
  sermons,
  title: ARTIST,
})

const renderScreen = () => renderWithProviders(<PreacherPlaylistScreen />)

const getHeaderSlot = (slot: 'headerLeft' | 'headerRight') => {
  const call = mockSetOptions.mock.calls.find(
    ([opts]: [{ headerLeft?: unknown; headerRight?: unknown }]) => typeof opts[slot] === 'function',
  )
  if (!call) throw new Error(`${slot} was not set via navigation options`)
  return call[0][slot] as ComponentType
}

describe('<PreacherPlaylistScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    delete mockParams.preacher
    mockParams.artist = ARTIST
    mockSource.mockReturnValue({
      hasMore: false,
      isLoading: false,
      isLoadingMore: false,
      loadMore: jest.fn(),
      playlist: buildPlaylist(),
    })
  })

  test('does not set a stack header title (the name lives in the hero)', async () => {
    await renderScreen()

    expect(mockUseScreenTransitionTracking).toHaveBeenCalled()
    expect(mockSource).toHaveBeenCalledWith({ artist: ARTIST })
    expect(mockSetOptions).not.toHaveBeenCalledWith({ headerTitle: ARTIST })
  })

  test('passes the preacher uuid route param to the source', async () => {
    mockParams.artist = undefined
    mockParams.preacher = PREACHER_ID

    await renderScreen()

    expect(mockSource).toHaveBeenCalledWith({ preacher: PREACHER_ID })
  })

  test('prefers the preacher uuid when both route params are present', async () => {
    mockParams.preacher = PREACHER_ID

    await renderScreen()

    expect(mockSource).toHaveBeenCalledWith({ preacher: PREACHER_ID })
  })

  test('renders the preacher sermons through the playlist track rows', async () => {
    const { getByText } = await renderScreen()

    expect(getByText(ARTIST)).toBeTruthy()
    expect(getByText(SERMON_1.title)).toBeTruthy()
    expect(getByText(SERMON_2.title)).toBeTruthy()

    await fireEvent.press(getByText(SERMON_1.title))

    expect(mockPlayNewSermon).toHaveBeenCalledWith({
      playlist: expect.objectContaining({ title: ARTIST }),
      sermon: SERMON_1,
    })
  })

  test('hides the hero controls and the summary footer block', async () => {
    const { queryByLabelText, queryByText } = await renderScreen()

    expect(queryByLabelText(HERO_PLAY_LABEL)).toBeNull()
    expect(queryByLabelText(HERO_SCROLL_LABEL)).toBeNull()
    expect(queryByLabelText(PREACHERS_TITLE)).toBeNull()
    expect(queryByText(SUMMARY_TEXT)).toBeNull()
  })

  test('paints the hero and skeleton rows immediately while the first page loads', async () => {
    mockSource.mockReturnValue({
      isLoading: true,
      isLoadingMore: false,
      playlist: buildPlaylist([]),
    })

    const { container, getAllByTestId } = await renderScreen()

    expect(screen.getByText(ARTIST)).toBeTruthy()
    expect(getAllByTestId('tracks-list-item-skeleton')).toHaveLength(6)
    expect(container.queryAll(node => node.type === 'ActivityIndicator')).toHaveLength(0)
    expect(screen.queryByText(INVALID_ARTIST_MESSAGE)).toBeNull()
  })

  test('loads the next page when the list end is reached', async () => {
    const loadMore = jest.fn()
    mockSource.mockReturnValue({
      hasMore: true,
      isLoading: false,
      isLoadingMore: false,
      loadMore,
      playlist: buildPlaylist([SERMON_1]),
    })

    const { getByTestId } = await renderScreen()

    await act(async () => {
      getByTestId(LIST_TEST_ID).props.onEndReached()
    })

    expect(loadMore).toHaveBeenCalledTimes(1)
  })

  test('does not load when there is no next page or one is already loading', async () => {
    const loadMore = jest.fn()
    mockSource.mockReturnValue({
      hasMore: false,
      isLoading: false,
      isLoadingMore: false,
      loadMore,
      playlist: buildPlaylist([SERMON_1]),
    })
    const { getByTestId, rerender } = await renderScreen()

    await act(async () => {
      getByTestId(LIST_TEST_ID).props.onEndReached()
    })
    expect(loadMore).not.toHaveBeenCalled()

    mockSource.mockReturnValue({
      hasMore: true,
      isLoading: false,
      isLoadingMore: true,
      loadMore,
      playlist: buildPlaylist([SERMON_1]),
    })
    await act(async () => {
      rerender(<PreacherPlaylistScreen />)
    })

    await act(async () => {
      getByTestId(LIST_TEST_ID).props.onEndReached()
    })
    expect(loadMore).not.toHaveBeenCalled()
  })

  test('shows the footer indicator inside the list while the next page loads', async () => {
    mockSource.mockReturnValue({
      hasMore: true,
      isLoading: false,
      isLoadingMore: true,
      loadMore: jest.fn(),
      playlist: buildPlaylist([SERMON_1]),
    })

    const { container, queryAllByTestId } = await renderScreen()

    expect(screen.getByText(SERMON_1.title)).toBeTruthy()
    expect(screen.queryByText(SERMON_2.title)).toBeNull()
    expect(queryAllByTestId('tracks-list-item-skeleton')).toHaveLength(0)
    const spinners = container.queryAll(node => node.type === 'ActivityIndicator')
    expect(spinners).toHaveLength(1)
    let ancestor = spinners[0].parent
    while (ancestor && ancestor.props.testID !== LIST_TEST_ID) ancestor = ancestor.parent
    expect(ancestor).not.toBeNull()
  })

  test('shows the invalid preacher state without fetching for a missing target', async () => {
    mockParams.artist = undefined
    mockSource.mockReturnValue({ isLoading: false, playlist: undefined })

    await renderScreen()

    expect(screen.getByText(INVALID_ARTIST_MESSAGE)).toBeTruthy()
    expect(mockSource).toHaveBeenCalledWith(null)
    expect(mockSetOptions).not.toHaveBeenCalledWith(
      expect.objectContaining({ headerTitle: expect.anything() }),
    )
  })

  test('shows the invalid preacher state when the preacher uuid cannot be resolved', async () => {
    mockParams.artist = undefined
    mockParams.preacher = PREACHER_ID
    mockSource.mockReturnValue({
      hasMore: false,
      isLoading: false,
      isLoadingMore: false,
      loadMore: jest.fn(),
      playlist: undefined,
    })

    await renderScreen()

    expect(screen.getByText(INVALID_ARTIST_MESSAGE)).toBeTruthy()
    expect(mockSource).toHaveBeenCalledWith({ preacher: PREACHER_ID })
  })

  test('keeps the loading view while the preacher uuid is resolving', async () => {
    mockParams.artist = undefined
    mockParams.preacher = PREACHER_ID
    mockSource.mockReturnValue({
      hasMore: false,
      isLoading: true,
      isLoadingMore: false,
      loadMore: jest.fn(),
      playlist: undefined,
    })

    await renderScreen()

    expect(screen.queryByText(INVALID_ARTIST_MESSAGE)).toBeNull()
  })

  test('threads the preacher page share builder into the header actions island', async () => {
    const { ctx } = await renderScreen()

    const HeaderRight = getHeaderSlot('headerRight')
    await act(async () => {
      renderWithProviders(<HeaderRight />, { ctx })
    })

    expect(screen.getByText(`SHARE_URL:${buildPreacherPlaylistShareUrl(ARTIST)}`)).toBeTruthy()
  })

  test('disables sharing while the virtual playlist is loading', async () => {
    mockSource.mockReturnValue({
      isLoading: true,
      isLoadingMore: false,
      playlist: buildPlaylist(),
    })

    const { ctx } = await renderScreen()

    const HeaderRight = getHeaderSlot('headerRight')
    await act(async () => {
      renderWithProviders(<HeaderRight />, { ctx })
    })

    expect(screen.getByText('SHARE_URL:none')).toBeTruthy()
  })

  test('disables sharing when the preacher playlist is not found', async () => {
    mockParams.artist = undefined
    delete mockParams.preacher
    mockSource.mockReturnValue({ isLoading: false, playlist: undefined })

    const { ctx } = await renderScreen()

    const HeaderRight = getHeaderSlot('headerRight')
    await act(async () => {
      renderWithProviders(<HeaderRight />, { ctx })
    })

    expect(screen.getByText('SHARE_URL:none')).toBeTruthy()
  })
})
