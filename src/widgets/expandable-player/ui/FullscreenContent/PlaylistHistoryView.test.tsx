import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { setVerticalScrollThumbColor } from 'scrollbar-tint'
import {
  HISTORY_PLAYBACK_ERROR_MESSAGE,
  HISTORY_PLAYBACK_ORIGIN_LABEL,
  historyAtom,
  type ListeningHistoryEntry,
} from 'entities/listening-history'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks/renderWithProviders'
import { BAR_BOTTOM_INSET_MIN } from 'shared/ui/layout'
import { COLORS, PLAYER_SUBTITLE_ALPHA, withAlpha } from 'shared/ui/theme'
import { getWideHistoryListBottomPadding, getWideQueueFadeTopInset } from '../../lib/wideQueueFade'
import { PlaylistHistoryView } from './PlaylistHistoryView'
import { playlistInlineListContent } from './PlaylistInlineView.styles'

const EMPTY_HISTORY_TEXT = 'История пуста'
const CLEAR_ACCESSIBILITY_LABEL = 'Очистить историю'
const CLEAR_DIALOG_TITLE = 'Очистить историю?'
const HISTORY_BAND_TITLE = 'История'
const isInvertedList = (props: Record<string, unknown>) => props.isInvertedVirtualizedList === true
const mockOpenChoice = jest.fn()
const mockResolvePlaylist = jest.fn()
const mockSetVerticalScrollThumbColor = jest.mocked(setVerticalScrollThumbColor)
const mockPlaybackChoiceParams: Array<{ errorMessage: string; originLabel?: string }> = []
const mockRowProps: Array<{
  item: { id: string; subtitle?: string; title: string }
  onPress: () => void
}> = []

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => (node === null || node === undefined ? null : 77),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
}))

jest.mock('features/playback-choice', () => ({
  usePlaybackChoice: (params: { errorMessage: string; originLabel?: string }) => {
    mockPlaybackChoiceParams.push(params)
    return { dialog: null, openChoice: mockOpenChoice }
  },
}))

jest.mock('entities/listening-history', () => {
  const actual = jest.requireActual('entities/listening-history')
  return {
    ...actual,
    resolveEntryFallbackPlaylist: (...args: unknown[]) => mockResolvePlaylist(...args),
  }
})

jest.mock('./PlaylistInlineRow', () => {
  const React = jest.requireActual('react')
  const { Pressable, Text } = jest.requireActual('react-native')

  return {
    PlaylistInlineRow: (props: (typeof mockRowProps)[number]) => {
      mockRowProps.push(props)
      return React.createElement(
        Pressable,
        { accessibilityRole: 'button', onPress: props.onPress },
        React.createElement(Text, null, props.item.title),
      )
    },
  }
})

jest.mock('../ExpandablePlayer/BlurhashBackground', () => ({
  BlurhashBackground: jest.fn(() => null),
}))

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const makeEntry = (id: string, lastPlayedAt: number): ListeningHistoryEntry => ({
  durationMs: 1000,
  lastPlayedAt,
  playlist: {
    artwork: null,
    id: `playlist-${id}`,
    sermons: [],
    title: `Плейлист ${id}`,
  },
  positionMs: 0,
  sermon: {
    artist: 'Автор',
    artwork: null,
    audioUrl: `https://example.com/${id}.mp3`,
    id,
    title: `Проповедь ${id}`,
  },
})

const INSETS = { left: 0, right: 0, top: 0 }

const renderView = async ({
  audioId = 'current',
  entries = [],
  isHistoryReady = true,
  isShown = true,
  isWide,
}: {
  audioId?: string
  entries?: ListeningHistoryEntry[]
  isHistoryReady?: boolean
  isShown?: boolean
  isWide?: boolean
} = {}) => {
  const ctx = getSharedTestCtx()
  historyAtom(ctx, entries)
  return renderWithProviders(
    <PlaylistHistoryView
      insets={INSETS}
      isWide={isWide}
      audioId={audioId}
      isShown={isShown}
      onBackToQueue={jest.fn()}
      isHistoryReady={isHistoryReady}
      historyScrollY={makeMutable(0)}
    />,
    { ctx },
  )
}

describe('<PlaylistHistoryView>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPlaybackChoiceParams.length = 0
    mockRowProps.length = 0
    mockResolvePlaylist.mockImplementation(async (_sermon: unknown, fallback: unknown) => fallback)
  })

  test('uses the shared history playback labels', async () => {
    await renderView()

    expect(mockPlaybackChoiceParams.at(-1)).toEqual(
      expect.objectContaining({
        errorMessage: HISTORY_PLAYBACK_ERROR_MESSAGE,
        originLabel: HISTORY_PLAYBACK_ORIGIN_LABEL,
      }),
    )
  })

  test('shows the band with an empty area and no rows before the page is prewarmed', async () => {
    const { ctx, rerender } = await renderView({
      audioId: 'current',
      entries: [makeEntry('a', 1000), makeEntry('b', 2000)],
      isHistoryReady: false,
    })

    expect(screen.getByText(HISTORY_BAND_TITLE)).toBeTruthy()
    expect(mockRowProps).toHaveLength(0)
    expect(screen.root?.queryAll(node => isInvertedList(node.props))).toHaveLength(0)
    expect(screen.queryByText(EMPTY_HISTORY_TEXT)).toBeNull()
    expect(screen.getByLabelText(CLEAR_ACCESSIBILITY_LABEL).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    )
    expect(ctx.get(historyAtom)).toHaveLength(2)

    await rerender(
      <PlaylistHistoryView
        isHistoryReady
        insets={INSETS}
        audioId='current'
        onBackToQueue={jest.fn()}
        historyScrollY={makeMutable(0)}
      />,
    )

    expect(mockRowProps.map(props => props.item.id)).toEqual(['b', 'a'])
    expect(screen.root?.queryAll(node => isInvertedList(node.props))).toHaveLength(1)
  })

  test('renders history newest first and excludes the current sermon', async () => {
    const entries = [
      makeEntry('a', 1000),
      makeEntry('current', 5000),
      makeEntry('c', 3000),
      makeEntry('b', 2000),
    ]
    await renderView({ audioId: 'current', entries })

    expect(mockRowProps.map(props => props.item.id)).toEqual(['c', 'b', 'a'])
    expect(screen.queryByText('Проповедь current')).toBeNull()
  })

  test('renders the newest-first rows inverted with the band pinned outside the scroll', async () => {
    const entries = [makeEntry('a', 1000), makeEntry('b', 2000)]
    await renderView({ audioId: 'current', entries })

    const scrolls = screen.root?.queryAll(node => isInvertedList(node.props))
    expect(scrolls).toHaveLength(1)
    expect(scrolls?.[0].props.stickyHeaderIndices).toEqual([])
    expect(mockRowProps.map(props => props.item.id)).toEqual(['b', 'a'])

    let node: typeof screen.root = screen.getByText(HISTORY_BAND_TITLE).parent
    let bandInsideScroll = false
    while (node) {
      if (isInvertedList(node.props)) bandInsideScroll = true
      node = node.parent
    }
    expect(bandInsideScroll).toBe(false)
  })

  test('reacts to a track switch by excluding the new current sermon', async () => {
    const { ctx, rerender } = await renderView({
      audioId: 'a',
      entries: [makeEntry('a', 1000), makeEntry('b', 2000), makeEntry('c', 3000)],
    })
    expect(mockRowProps.map(props => props.item.id)).toEqual(['c', 'b'])

    mockRowProps.length = 0
    await rerender(
      <PlaylistHistoryView
        audioId='c'
        isHistoryReady
        insets={INSETS}
        onBackToQueue={jest.fn()}
        historyScrollY={makeMutable(0)}
      />,
    )
    expect(ctx.get(historyAtom)).toHaveLength(3)
    expect(mockRowProps.map(props => props.item.id)).toEqual(['b', 'a'])
  })

  test('opens the page with the empty state and a disabled clear button on empty history', async () => {
    const { ctx } = await renderView({ entries: [] })

    expect(screen.getByText(HISTORY_BAND_TITLE)).toBeTruthy()
    const emptyText = screen.getByText(EMPTY_HISTORY_TEXT)
    expect(StyleSheet.flatten(emptyText.props.style)).toMatchObject({
      color: withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA),
    })
    const clear = screen.getByLabelText(CLEAR_ACCESSIBILITY_LABEL)
    expect(clear.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }))
    fireEvent.press(clear)
    expect(screen.queryByText(CLEAR_DIALOG_TITLE)).toBeNull()
    expect(ctx.get(historyAtom)).toEqual([])
  })

  test('taps a row into the play-from-history choice flow with the resolved playlist', async () => {
    const entry = makeEntry('a', 1000)
    const fullPlaylist = { ...entry.playlist, sermons: [], title: 'Полный плейлист' }
    mockResolvePlaylist.mockResolvedValue(fullPlaylist)
    await renderView({ audioId: 'current', entries: [entry] })

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Проповедь a' }))
    })

    await waitFor(() => {
      expect(mockResolvePlaylist).toHaveBeenCalledWith(entry.sermon, entry.playlist)
      expect(mockOpenChoice).toHaveBeenCalledWith(entry.sermon, fullPlaylist)
    })
  })

  test('clears history through the confirmation modal and empties live', async () => {
    const { ctx } = await renderView({
      audioId: 'current',
      entries: [makeEntry('a', 1000), makeEntry('b', 2000)],
    })

    await act(async () => {
      fireEvent.press(screen.getByLabelText(CLEAR_ACCESSIBILITY_LABEL))
    })
    await waitFor(() => {
      expect(screen.getByText(CLEAR_DIALOG_TITLE)).toBeTruthy()
    })
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Очистить' }))
    })

    await waitFor(() => {
      expect(ctx.get(historyAtom)).toEqual([])
    })
    expect(screen.getByText(EMPTY_HISTORY_TEXT)).toBeTruthy()
    expect(screen.getByLabelText(CLEAR_ACCESSIBILITY_LABEL).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    )
  })

  test('re-enables the clear button live when history entries appear', async () => {
    const { ctx } = await renderView({ entries: [] })
    expect(screen.getByLabelText(CLEAR_ACCESSIBILITY_LABEL).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    )

    await act(async () => {
      historyAtom(ctx, [makeEntry('a', 1000)])
    })

    const clear = screen.getByLabelText(CLEAR_ACCESSIBILITY_LABEL)
    expect(clear.props.accessibilityState).toEqual(expect.objectContaining({ disabled: false }))
    await act(async () => {
      fireEvent.press(clear)
    })
    await waitFor(() => {
      expect(screen.getByText(CLEAR_DIALOG_TITLE)).toBeTruthy()
    })
  })

  test('hides the native scrollbar while the history page is not shown', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    try {
      await renderView({ entries: [makeEntry('a', 1000)], isShown: false })

      const list = getHistoryList()
      expect(list?.props.showsVerticalScrollIndicator).toBe(false)
      expect(list?.props.indicatorStyle).toBe('white')
    } finally {
      restorePlatform.restore()
    }
  })

  test('shows a white native scrollbar on the shown history page', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    try {
      await renderView({ entries: [makeEntry('a', 1000)], isShown: true })

      const list = getHistoryList()
      expect(list?.props.showsVerticalScrollIndicator).toBe(true)
      expect(list?.props.indicatorStyle).toBe('white')
    } finally {
      restorePlatform.restore()
    }
  })

  test('uses the native Android indicator with a white thumb tint on the shown history page only', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const renderHistoryPage = (isShown: boolean) => (
        <PlaylistHistoryView
          isHistoryReady
          insets={INSETS}
          isShown={isShown}
          audioId='current'
          onBackToQueue={jest.fn()}
          historyScrollY={makeMutable(0)}
        />
      )
      const view = await renderWithProviders(renderHistoryPage(false))

      expect(getHistoryList()?.props.showsVerticalScrollIndicator).toBe(false)
      expect(mockSetVerticalScrollThumbColor).not.toHaveBeenCalledWith(expect.any(Number), -1)

      mockSetVerticalScrollThumbColor.mockClear()
      await view.rerender(renderHistoryPage(true))

      expect(getHistoryList()?.props.showsVerticalScrollIndicator).toBe(true)
      expect(getHistoryList()?.props.indicatorStyle).toBe('white')
      expect(mockSetVerticalScrollThumbColor).toHaveBeenCalledWith(expect.any(Number), -1)

      mockSetVerticalScrollThumbColor.mockClear()
      await view.rerender(renderHistoryPage(false))

      expect(getHistoryList()?.props.showsVerticalScrollIndicator).toBe(false)
      expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(expect.any(Number), null)
    } finally {
      restorePlatform.restore()
    }
  })

  test('puts the wide history bottom air at the inverted visual bottom above the fade band', async () => {
    const bottomPadding = BAR_BOTTOM_INSET_MIN
    await renderView({ entries: [makeEntry('a', 1000)], isWide: true })
    const style = StyleSheet.flatten(getHistoryList()?.props.contentContainerStyle)
    const air = getWideHistoryListBottomPadding(bottomPadding)

    expect(style?.paddingTop).toBe(air)
    expect(style?.paddingBottom).toBe(playlistInlineListContent.paddingBottom)
  })

  test('keeps a single wide history row fully inside the opaque region', async () => {
    const bottomPadding = BAR_BOTTOM_INSET_MIN
    await renderView({ entries: [makeEntry('a', 1000)], isWide: true })
    const style = StyleSheet.flatten(getHistoryList()?.props.contentContainerStyle)
    const paddingTop = style?.paddingTop
    if (typeof paddingTop !== 'number') throw new Error('history bottom air is not numeric')
    const viewportBottom = 600
    const rowBottom = viewportBottom - paddingTop
    const opaqueBoundary = viewportBottom - getWideQueueFadeTopInset(bottomPadding)

    expect(rowBottom).toBeLessThanOrEqual(opaqueBoundary)
  })

  test('lets the wide history last row scroll clear above the fade band', async () => {
    const bottomPadding = BAR_BOTTOM_INSET_MIN
    const entries = Array.from({ length: 20 }, (_, index) => makeEntry(`h${index}`, 1000 + index))
    await renderView({ entries, isWide: true })
    const style = StyleSheet.flatten(getHistoryList()?.props.contentContainerStyle)

    expect(style?.paddingTop).toBe(getWideHistoryListBottomPadding(bottomPadding))
    expect(style?.paddingTop).toBeGreaterThanOrEqual(getWideQueueFadeTopInset(bottomPadding))
  })

  test('keeps the narrow history list bottom air unchanged', async () => {
    await renderView({ entries: [makeEntry('a', 1000)] })
    const style = StyleSheet.flatten(getHistoryList()?.props.contentContainerStyle)

    expect(style?.paddingTop).toBeUndefined()
    expect(style?.paddingBottom).toBe(playlistInlineListContent.paddingBottom)
  })
})

const getHistoryList = () => screen.root?.queryAll(node => isInvertedList(node.props))[0] ?? null
