import { createCtx } from '@reatom/framework'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import {
  clearHistoryAction,
  historyAtom,
  isHistoryLoadedAtom,
  type ListeningHistoryEntry,
  markSermonListenedAction,
  removeHistoryEntryAction,
} from 'entities/listening-history'
import { usePlayNewSermon } from 'entities/player'
import { FAVORITES_PLAYLIST, myPlaylistsAtom } from 'entities/playlist'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { resolveEntryFallbackPlaylist } from '../lib/resolveEntryFallbackPlaylist'
import { HistoryHeaderMenu } from './HistoryHeaderMenu'
import { HistoryScreen } from './HistoryScreen'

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
  useNavigation: () => ({ setOptions: jest.fn() }),
}))

jest.mock('../lib/resolveEntryFallbackPlaylist', () => ({
  resolveEntryFallbackPlaylist: jest.fn(),
}))

jest.mock('entities/section/@x/listening-history', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    dynamicSectionsAtom: atom([], 'testDynamicSectionsAtom'),
    getCachedSections: jest.fn(),
  }
})

// The real buildHistoryMenuActions imports its actions via relative paths
// (./removeHistoryEntry, ./markSermonListened), so a barrel-level mock would not
// intercept them. Mock the inner modules instead and keep the real builder.
jest.mock('entities/listening-history/lib/markSermonListened', () => ({
  markSermonListenedAction: jest.fn(),
}))

jest.mock('entities/listening-history/lib/removeHistoryEntry', () => {
  const actual = jest.requireActual('entities/listening-history/lib/removeHistoryEntry')
  return {
    ...actual,
    removeHistoryEntryAction: jest.fn(),
  }
})

jest.mock('entities/listening-history', () => {
  const actual = jest.requireActual('entities/listening-history')
  return {
    ...actual,
    clearHistoryAction: jest.fn(),
  }
})

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    currentAudioAtom: atom(null, 'testCurrentAudioAtom'),
    isPlayingAtom: atom(false, 'testIsPlayingAtom'),
    usePlayNewSermon: jest.fn(() => jest.fn()),
  }
})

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
      {props.menuActions?.map((action, i) => (
        <Pressable key={i} onPress={action.onPress}>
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

const MOCK_SERMON_ID = 'sermon-1'
const MOCK_SERMON_TITLE = 'Проповедь о вере'
const DIALOG_TITLE = 'Где воспроизвести проповедь?'

const mockSermon = {
  artist: 'Test Artist',
  artwork: 'https://example.com/art.jpg',
  audioUrl: 'https://example.com/audio.mp3',
  id: MOCK_SERMON_ID,
  title: MOCK_SERMON_TITLE,
}

const mockEntry: ListeningHistoryEntry = {
  durationMs: 120000,
  lastPlayedAt: Date.now() - 3600000,
  playlist: {
    artwork: 'https://example.com/playlist.jpg',
    id: 'playlist-1',
    sermons: [],
    title: 'Test Playlist',
  },
  positionMs: 30000,
  sermon: mockSermon,
}

const seedHistory = (entries: ListeningHistoryEntry[] = []) => {
  const ctx = createCtx()
  historyAtom(ctx, entries)
  isHistoryLoadedAtom(ctx, true)
  return ctx
}

const BACK_HINT = 'к кнопке назад'

describe('<HistoryScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // In Jest, host-component measureInWindow never fires its callback, so the
    // header menu would never open. Mock the measurement with fixed geometry.
    mockMeasureInWindow({ height: 44, width: 44, x: 300, y: 100 })
    // Keep the real resolver's "entry snapshot is the last resort" contract so
    // the chooser tests below see the entry playlist unless a test overrides it.
    jest
      .mocked(resolveEntryFallbackPlaylist)
      .mockImplementation(async (_sermon, originPlaylist) => originPlaylist ?? undefined)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders entries with titles and subtitles', async () => {
    const ctx = seedHistory([mockEntry])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(getByText(MOCK_SERMON_TITLE)).toBeTruthy()
  })

  test('keeps the history list free of the track-list top hairline', async () => {
    const ctx = seedHistory([mockEntry])

    const { container } = await renderWithProviders(<HistoryScreen />, { ctx })

    const list = container.queryAll(
      node => node.props.data !== undefined && node.props.contentContainerStyle !== undefined,
    )[0]
    if (list === undefined) throw new Error('History track list was not rendered')
    const style = StyleSheet.flatten(list.props.contentContainerStyle)

    expect(style?.borderTopWidth).toBeUndefined()
  })

  test('shows empty state when history is empty', async () => {
    const ctx = seedHistory([])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    expect(getByText('История пуста')).toBeTruthy()
  })

  test('shows skeleton rows while history is loading', async () => {
    const ctx = createCtx()
    isHistoryLoadedAtom(ctx, false)

    const { getAllByTestId, queryByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    expect(getAllByTestId('tracks-list-item-skeleton')).toHaveLength(6)
    expect(queryByText('История пуста')).toBeNull()
  })

  test('row press with a single candidate opens the chooser instead of playing', async () => {
    const playNewSermonMock = jest.fn()
    jest.mocked(usePlayNewSermon).mockReturnValue(playNewSermonMock)

    const ctx = seedHistory([mockEntry])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    await act(async () => {
      fireEvent.press(getByText('Play'))
    })

    expect(getByText(DIALOG_TITLE)).toBeTruthy()
    expect(playNewSermonMock).not.toHaveBeenCalled()
  })

  test('row press resolves the full playlist before the chooser plays it', async () => {
    const playNewSermonMock = jest.fn()
    jest.mocked(usePlayNewSermon).mockReturnValue(playNewSermonMock)
    const fullPlaylist = {
      ...mockEntry.playlist,
      sermons: [mockSermon, { ...mockSermon, id: 'sermon-2' }],
    }
    jest.mocked(resolveEntryFallbackPlaylist).mockResolvedValue(fullPlaylist)

    const ctx = seedHistory([mockEntry])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    await act(async () => {
      fireEvent.press(getByText('Play'))
    })

    expect(resolveEntryFallbackPlaylist).toHaveBeenCalledWith(mockSermon, mockEntry.playlist)

    fireEvent.press(getByText(mockEntry.playlist.title))

    expect(playNewSermonMock).toHaveBeenCalledWith({
      playlist: fullPlaylist,
      sermon: mockSermon,
    })
  })

  test('row press degrades to the entry snapshot when the resolve rejects', async () => {
    const playNewSermonMock = jest.fn()
    jest.mocked(usePlayNewSermon).mockReturnValue(playNewSermonMock)
    jest.mocked(resolveEntryFallbackPlaylist).mockRejectedValue(new Error('storage read failed'))

    const ctx = seedHistory([mockEntry])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    await act(async () => {
      fireEvent.press(getByText('Play'))
    })

    fireEvent.press(getByText(mockEntry.playlist.title))

    expect(playNewSermonMock).toHaveBeenCalledWith({
      playlist: mockEntry.playlist,
      sermon: mockSermon,
    })
  })

  test('row press with several candidates opens the chooser', async () => {
    const playNewSermonMock = jest.fn()
    jest.mocked(usePlayNewSermon).mockReturnValue(playNewSermonMock)

    const favoritesWithSermon = {
      ...FAVORITES_PLAYLIST,
      sermonIds: [MOCK_SERMON_ID],
      sermons: [mockSermon],
    }
    const ctx = seedHistory([mockEntry])
    myPlaylistsAtom(ctx, [favoritesWithSermon])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    await act(async () => {
      fireEvent.press(getByText('Play'))
    })

    expect(getByText(DIALOG_TITLE)).toBeTruthy()
    expect(getByText('Плейлист, в котором было прослушано')).toBeTruthy()
    expect(playNewSermonMock).not.toHaveBeenCalled()

    fireEvent.press(getByText(favoritesWithSermon.title))

    expect(playNewSermonMock).toHaveBeenCalledWith({
      playlist: {
        artwork: null,
        description: '',
        id: favoritesWithSermon.id,
        sermons: [mockSermon],
        title: favoritesWithSermon.title,
      },
      sermon: mockSermon,
    })
  })

  test('row press with a synthetic origin and no alternatives plays the entry playlist directly', async () => {
    const playNewSermonMock = jest.fn()
    jest.mocked(usePlayNewSermon).mockReturnValue(playNewSermonMock)

    const syntheticEntry: ListeningHistoryEntry = {
      ...mockEntry,
      playlist: {
        artwork: null,
        id: MOCK_SERMON_ID,
        sermons: [mockSermon],
        title: MOCK_SERMON_TITLE,
      },
    }
    const ctx = seedHistory([syntheticEntry])

    const { getByText, queryByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    await act(async () => {
      fireEvent.press(getByText('Play'))
    })

    expect(playNewSermonMock).toHaveBeenCalledWith({
      playlist: syntheticEntry.playlist,
      sermon: mockSermon,
    })
    expect(queryByText(DIALOG_TITLE)).toBeNull()
  })

  test('remove menu action calls removeHistoryEntryAction with sermon id', async () => {
    const completedEntry: ListeningHistoryEntry = {
      ...mockEntry,
      durationMs: 120000,
      positionMs: 120000,
    }
    const ctx = seedHistory([completedEntry])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    fireEvent.press(getByText('Удалить из истории'))
    expect(removeHistoryEntryAction).toHaveBeenCalledTimes(1)
    expect(jest.mocked(removeHistoryEntryAction).mock.calls[0][1]).toBe(MOCK_SERMON_ID)
  })

  test('add-to-playlist menu action opens the modal with playlist membership rows', async () => {
    const ctx = seedHistory([mockEntry])
    myPlaylistsAtom(ctx, [{ ...FAVORITES_PLAYLIST, sermonIds: [] }])

    const { getAllByRole, getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    await act(async () => {
      fireEvent.press(getByText('Добавить в плейлист'))
      // The modal mounts one frame later so the context menu's native Modal
      // dismisses first; flush the scheduled requestAnimationFrame.
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(getAllByRole('checkbox')).toHaveLength(1)
  })

  test('add-to-playlist modal checks the playlist containing the tapped sermon', async () => {
    const containingPlaylist = {
      id: 'pl-1',
      sermonIds: [MOCK_SERMON_ID],
      sermons: [mockSermon],
      title: 'Проповеди недели',
    }
    const ctx = seedHistory([mockEntry])
    myPlaylistsAtom(ctx, [{ ...FAVORITES_PLAYLIST, sermonIds: [] }, containingPlaylist])

    const { getAllByRole, getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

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

  test('mark menu action calls markSermonListenedAction with sermon and entry playlist', async () => {
    const ctx = seedHistory([mockEntry])

    const { getByText } = await renderWithProviders(<HistoryScreen />, { ctx })

    fireEvent.press(getByText('Пометить прослушанной'))
    expect(markSermonListenedAction).toHaveBeenCalledTimes(1)
    expect(jest.mocked(markSermonListenedAction).mock.calls[0][1]).toEqual(mockSermon)
    expect(jest.mocked(markSermonListenedAction).mock.calls[0][2]).toEqual(mockEntry.playlist)
  })

  test('clear flow: open menu, select clear, confirm, clearHistoryAction called', async () => {
    const { container, getByRole, getByText } = await renderWithProviders(<HistoryHeaderMenu />)

    await act(async () => {
      fireEvent.press(getByRole('button', { name: 'Меню истории' }))
    })
    const clearMenuItem = await waitFor(() => getByText('Очистить историю'))

    const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
      includeSelf: true,
    })[0]
    await act(async () => {
      fireEvent(layoutView, 'layout', {
        nativeEvent: { layout: { height: 100, width: 180, x: 0, y: 0 } },
      })
    })

    fireEvent.press(clearMenuItem)
    const confirmButton = await waitFor(() => getByText('Очистить'))
    fireEvent.press(confirmButton)

    expect(clearHistoryAction).toHaveBeenCalledTimes(1)
  })

  test('shows the back/list hint chip while a row is keyboard-focused and hides it on pointer modality', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = seedHistory([mockEntry])
      isKeyboardFocusAtom(ctx, true)
      const { getAllByTestId, getByText, queryByText } = await renderWithProviders(
        <HistoryScreen />,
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
