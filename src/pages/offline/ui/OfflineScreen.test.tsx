import { createCtx } from '@reatom/framework'
import { act, fireEvent } from '@testing-library/react-native'
import { useNavigation } from 'expo-router'
import { Platform, StyleSheet } from 'react-native'
import { type OfflineSermonItem, useOfflineSermons } from 'features/offline-sermons'
import { sermonCachingEnabledAtom } from 'entities/offline-cache'
import { usePlayNewSermon } from 'entities/player'
import { FAVORITES_PLAYLIST, myPlaylistsAtom } from 'entities/playlist'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { OfflineScreen } from './OfflineScreen'

jest.mock('shared/ui/inset-sync', () => {
  const actual = jest.requireActual('shared/ui/inset-sync')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <Text>{`INSET_EDGES:${(edges ?? []).join('|')}`}</Text>
        {children}
      </>
    ),
  }
})

jest.mock('entities/offline-cache', () => ({
  ...jest.requireActual('entities/offline-cache'),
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
}))

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  return {
    Entypo: (props: { name: string }) => <Text>{props.name}</Text>,
    Ionicons: (props: { name: string }) => <Text>{props.name}</Text>,
    MaterialCommunityIcons: (props: { name: string }) => <Text>{props.name}</Text>,
  }
})

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: jest.fn(() => ({ setOptions: jest.fn() })),
}))

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    currentAudioAtom: atom(null, 'testCurrentAudioAtom'),
    isPlayingAtom: atom(false, 'testIsPlayingAtom'),
    usePlayNewSermon: jest.fn(() => jest.fn()),
  }
})

jest.mock('features/offline-sermons', () => ({
  useOfflineSermons: jest.fn(),
}))

jest.mock('entities/listening-history', () => ({
  useHistoryProgress: jest.fn(() => undefined),
}))

jest.mock('entities/track-list', () => {
  const {
    Pressable,
    StyleSheet: RNStyleSheet,
    Text,
    View: RNView,
  } = jest.requireActual('react-native')
  const TracksListItem = (props: {
    listFocus?: { onFocus?: () => void; tabIndex?: number }
    menuActions?: Array<{ onPress: () => void; text: string }>
    onPress: () => void
    subtitle?: string
    title: string
  }) => (
    <RNView
      testID='tracks-list-item'
      onFocus={props.listFocus?.onFocus}
      tabIndex={props.listFocus?.tabIndex}
    >
      <Text>{props.title}</Text>
      {props.subtitle && <Text>{props.subtitle}</Text>}
      <Pressable onPress={props.onPress}>
        <Text>Play</Text>
      </Pressable>
      {props.menuActions?.map((action, index) => (
        <Pressable key={index} onPress={action.onPress}>
          <Text>{action.text}</Text>
        </Pressable>
      ))}
    </RNView>
  )
  const TracksListSkeleton = ({ rowCount = 6 }: { rowCount?: number }) => (
    <>
      {Array.from({ length: rowCount }, (_, index) => (
        <RNView key={index} testID='tracks-list-item-skeleton' />
      ))}
    </>
  )

  return {
    createTracksListStyles: () => RNStyleSheet.create({ container: {}, divider: {} }),
    TRACK_LIST_ITEM_SIZES: jest.requireActual('entities/track-list').TRACK_LIST_ITEM_SIZES,
    TracksListItem,
    TracksListSkeleton,
  }
})

const CACHING_OFF_HINT_TEXT = 'Включите тумблер в шапке экрана'
const CACHING_OFF_TEXT = 'Сохранение в офлайн отключено'
const NO_SERMONS_TEXT = 'Нет офлайн-проповедей'
const OFFLINE_OPTION_TEXT = 'Все офлайн-проповеди'
const OFFLINE_LIST_LABEL = 'Плейлист всех скачанных проповедей'
const OFFLINE_ORIGIN_LABEL = 'Плейлист, из которого добавлено в офлайн'

const mockSermon = {
  artist: 'Test Artist',
  artwork: 'https://example.com/art.jpg',
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Офлайн-проповедь',
}

const mockItem: OfflineSermonItem = {
  playlist: {
    artwork: 'https://example.com/playlist.jpg',
    id: 'playlist-1',
    sermons: [mockSermon],
    title: 'Плейлист 1',
  },
  sermon: mockSermon,
}

const BACK_HINT = 'к кнопке назад'

describe('<OfflineScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(useOfflineSermons).mockReturnValue({ isLoading: false, items: [mockItem] })
  })

  test('renders sermon titles', async () => {
    const { getByText } = await renderWithProviders(<OfflineScreen />)

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(getByText('Офлайн-проповедь')).toBeTruthy()
  })

  test('keeps the offline list free of the track-list top hairline', async () => {
    const { container } = await renderWithProviders(<OfflineScreen />)

    const list = container.queryAll(
      node => node.props.data !== undefined && node.props.contentContainerStyle !== undefined,
    )[0]
    if (list === undefined) throw new Error('Offline track list was not rendered')
    const style = StyleSheet.flatten(list.props.contentContainerStyle)

    expect(style?.borderTopWidth).toBeUndefined()
  })

  test('shows empty state when no offline sermons', async () => {
    jest.mocked(useOfflineSermons).mockReturnValue({ isLoading: false, items: [] })

    const { getByText } = await renderWithProviders(<OfflineScreen />)

    expect(getByText(NO_SERMONS_TEXT)).toBeTruthy()
  })

  test('explains the empty list when offline saving is switched off', async () => {
    jest.mocked(useOfflineSermons).mockReturnValue({ isLoading: false, items: [] })
    const ctx = createCtx()
    sermonCachingEnabledAtom(ctx, false)

    const { getByText, queryByText } = await renderWithProviders(<OfflineScreen />, { ctx })

    expect(getByText(CACHING_OFF_TEXT)).toBeTruthy()
    expect(getByText(CACHING_OFF_HINT_TEXT)).toBeTruthy()
    expect(queryByText(NO_SERMONS_TEXT)).toBeNull()
  })

  test('shows skeleton rows on first load instead of the empty state', async () => {
    jest.mocked(useOfflineSermons).mockReturnValue({ isLoading: true, items: [] })

    const { getAllByTestId, queryByText } = await renderWithProviders(<OfflineScreen />)

    expect(getAllByTestId('tracks-list-item-skeleton')).toHaveLength(6)
    expect(queryByText(NO_SERMONS_TEXT)).toBeNull()
  })

  test('sets the offline header menu as headerRight', async () => {
    const setOptions = jest.fn()
    jest.mocked(useNavigation).mockReturnValue({ setOptions })

    await renderWithProviders(<OfflineScreen />)

    expect(setOptions).toHaveBeenCalledWith({ headerRight: expect.any(Function) })
  })

  test('row menu offers add-to-playlist and checks the playlist containing the sermon', async () => {
    const ctx = createCtx()
    myPlaylistsAtom(ctx, [
      { ...FAVORITES_PLAYLIST, sermonIds: [] },
      { id: 'pl-1', sermonIds: [mockSermon.id], sermons: [mockSermon], title: 'Проповеди недели' },
    ])

    const { getAllByRole, getByText } = await renderWithProviders(<OfflineScreen />, { ctx })

    await act(async () => {
      fireEvent.press(getByText('Добавить в плейлист'))
      // The modal mounts one frame later so the context menu's native Modal
      // dismisses first; flush the scheduled requestAnimationFrame.
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    const checkboxes = getAllByRole('checkbox')
    expect(checkboxes).toHaveLength(2)
    expect(checkboxes[0]).toBeChecked()
    expect(checkboxes[1]).not.toBeChecked()
  })

  test('one real candidate still opens the chooser with the offline option', async () => {
    const playNewSermonMock = jest.fn()
    jest.mocked(usePlayNewSermon).mockReturnValue(playNewSermonMock)

    const { getAllByText, getByText } = await renderWithProviders(<OfflineScreen />)

    await act(async () => {
      fireEvent.press(getByText('Play'))
    })

    expect(getByText('Где воспроизвести проповедь?')).toBeTruthy()
    expect(getByText(OFFLINE_OPTION_TEXT)).toBeTruthy()
    expect(getByText(OFFLINE_LIST_LABEL)).toBeTruthy()
    expect(getByText(OFFLINE_ORIGIN_LABEL)).toBeTruthy()
    expect(playNewSermonMock).not.toHaveBeenCalled()

    // The list row subtitle repeats the playlist title; the chooser row is last.
    const playlistRows = getAllByText(mockItem.playlist.title)
    expect(playlistRows.length).toBe(2)

    fireEvent.press(playlistRows[playlistRows.length - 1])

    expect(playNewSermonMock).toHaveBeenCalledWith({
      playlist: mockItem.playlist,
      sermon: mockItem.sermon,
    })
  })

  test('the offline option plays the all-offline playlist', async () => {
    const playNewSermonMock = jest.fn()
    jest.mocked(usePlayNewSermon).mockReturnValue(playNewSermonMock)

    const { getByText } = await renderWithProviders(<OfflineScreen />)

    await act(async () => {
      fireEvent.press(getByText('Play'))
    })
    await act(async () => {
      fireEvent.press(getByText(OFFLINE_OPTION_TEXT))
    })

    expect(playNewSermonMock).toHaveBeenCalledWith({
      playlist: expect.objectContaining({ id: 'offline-list', sermons: [mockSermon] }),
      sermon: mockItem.sermon,
    })
  })

  test('shows the back/list hint chip while a row is keyboard-focused and hides it on pointer modality', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = createCtx()
      isKeyboardFocusAtom(ctx, true)
      const { getAllByTestId, getByText, queryByText } = await renderWithProviders(
        <OfflineScreen />,
        { ctx },
      )

      expect(queryByText(BACK_HINT)).toBeNull()

      await act(async () => {
        fireEvent(getAllByTestId('tracks-list-item')[0], 'focus')
      })

      expect(getByText('Tab')).toBeTruthy()
      expect(getByText(BACK_HINT)).toBeTruthy()
      expect(getByText('по списку')).toBeTruthy()

      await act(async () => {
        isKeyboardFocusAtom(ctx, false)
      })

      expect(queryByText(BACK_HINT)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })
})
