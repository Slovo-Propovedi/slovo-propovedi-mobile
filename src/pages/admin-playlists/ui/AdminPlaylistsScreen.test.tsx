import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { playlistsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { resetInsetsCacheForTests } from 'shared/ui/layout'
import { AdminPlaylistsScreen } from './AdminPlaylistsScreen'

// MarqueeText renders the title twice (visible + measurer), so a single-Text
// stub keeps text queries unambiguous in list-row tests.
jest.mock('shared/ui/marquee-text/marquee-text', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    MarqueeText: ({ testID, text }: { testID?: string; text: string }) => (
      <Text testID={testID}>{text}</Text>
    ),
  }
})

const mockFindAll = jest.fn()
const mockPush = jest.fn()

jest.mock('shared/api', () => ({
  playlistsApi: {
    getPlaylists: () => ({ playlistControllerFindAll: mockFindAll }),
  },
}))

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => () => void | void) => {
    const { useEffect } = jest.requireActual('react') as {
      useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
    }
    useEffect(callback, [callback])
  },
  useIsFocused: () => true,
  useRouter: () => ({ push: mockPush }),
}))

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

const SCROLL_HOST_TYPES = new Set(['RCTScrollView', 'ScrollView'])
const CREATE_BUTTON_LABEL = 'Создать плейлист'

let mockTopInset = 24
let mockLeftInset = 0

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({
      bottom: 0,
      left: mockLeftInset,
      right: 0,
      top: mockTopInset,
    }),
  }
})

// The screen root is the only padded ancestor of the scroll host; the wrapper
// stays as the native first-frame bridge beside the cache-driven JS padding.
const rootPadding = (edge: 'paddingLeft' | 'paddingTop'): number => {
  const [scrollHost] =
    screen.root?.queryAll(instance => SCROLL_HOST_TYPES.has(String(instance.type))) ?? []
  let padding = 0
  let current: null | TestInstance = scrollHost ?? null

  while (current !== null) {
    padding += StyleSheet.flatten(current.props.style)?.[edge] ?? 0
    current = current.parent
  }

  return padding
}

const findRefreshControl = (element: TestInstance) => {
  let current: null | TestInstance = element

  while (current !== null) {
    if (SCROLL_HOST_TYPES.has(String(current.type))) return current.props.refreshControl
    current = current.parent
  }

  throw new Error('Expected a scroll host ancestor, none found')
}

describe('<AdminPlaylistsScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockTopInset = 24
    mockLeftInset = 0
    resetInsetsCacheForTests()
  })

  test('leaves the safe-area padding to the inset-sync wrapper', async () => {
    mockFindAll.mockResolvedValue({ count: 0, playlists: [] })
    mockLeftInset = 8

    const { getByText } = await renderWithProviders(<AdminPlaylistsScreen />)

    expect(getByText('INSET_EDGES:top|left|right')).toBeTruthy()
    expect(rootPadding('paddingTop')).toBe(0)
    expect(rootPadding('paddingLeft')).toBe(0)
  })

  test('renders playlists with sermon and section counters', async () => {
    const playlist = playlistsMocks.getPlaylistControllerFindAllResponseMock({
      playlists: [
        {
          artwork: 'cover',
          cover: null,
          createdAt: '2024-01-01T12:00:00',
          description: 'Описание',
          durationSeconds: 0,
          id: 'p1',
          preachers: [],
          sections: [],
          sermons: [],
          title: 'Первый',
        },
      ],
    })
    mockFindAll.mockResolvedValue(playlist)

    const { findByText } = await renderWithProviders(<AdminPlaylistsScreen />)

    expect(await findByText('Первый')).toBeTruthy()
    expect(await findByText('0 проповедей · 0 разделов · 1 января 2024')).toBeTruthy()
  })

  test('navigates to the detail screen on row press', async () => {
    mockFindAll.mockResolvedValue(
      playlistsMocks.getPlaylistControllerFindAllResponseMock({
        playlists: [
          {
            artwork: 'cover',
            cover: null,
            createdAt: '2024-01-01T00:00:00Z',
            description: 'Описание',
            durationSeconds: 0,
            id: 'p1',
            preachers: [],
            sections: [],
            sermons: [],
            title: 'Первый',
          },
        ],
      }),
    )

    const { findByText } = await renderWithProviders(<AdminPlaylistsScreen />)

    fireEvent.press(await findByText('Первый'))

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        params: { id: 'p1' },
        pathname: '/admin/playlists/[id]',
      }),
    )
  })

  test('navigates to the create screen from the header button', async () => {
    mockFindAll.mockResolvedValue(playlistsMocks.getPlaylistControllerFindAllResponseMock())

    const { findByLabelText } = await renderWithProviders(<AdminPlaylistsScreen />)

    fireEvent.press(await findByLabelText(CREATE_BUTTON_LABEL))

    expect(mockPush).toHaveBeenCalledWith('/admin/playlists/create')
  })

  test('shows the empty state when there are no playlists', async () => {
    mockFindAll.mockResolvedValue({ count: 0, playlists: [] })

    const { findByText } = await renderWithProviders(<AdminPlaylistsScreen />)

    expect(await findByText('Плейлистов пока нет')).toBeTruthy()
  })

  test('shows skeleton rows in the list area while the first page loads', async () => {
    mockFindAll.mockReturnValue(new Promise(() => undefined))

    const { findAllByTestId, findByText } = await renderWithProviders(<AdminPlaylistsScreen />)

    expect(await findByText('Плейлисты')).toBeTruthy()
    expect((await findAllByTestId('admin-skeleton-row')).length).toBeGreaterThan(0)
  })

  test('reloads the list sorted by title when picked from the sort select', async () => {
    mockFindAll.mockResolvedValue({ count: 0, playlists: [] })

    const { findAllByText, findByText, unmount } = await renderWithProviders(
      <AdminPlaylistsScreen />,
    )

    // Async queries are awaited OUTSIDE act: RNTL's `findBy*` disables
    // IS_REACT_ACT_ENVIRONMENT for its whole run while an enclosing act still
    // holds React's act queue open, so an update landing in that window is
    // reported as an act race.
    const currentSort = await findByText('По дате')
    await act(async () => {
      await fireEvent.press(currentSort)
    })

    const titleOption = (await findAllByText('По названию'))[0]
    await act(async () => {
      await fireEvent.press(titleOption)
    })

    await waitFor(() =>
      expect(mockFindAll).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'title' })),
    )

    await unmount()
  })

  test('reloads the first page when pulled to refresh', async () => {
    mockFindAll.mockResolvedValue({ count: 0, playlists: [] })

    const { findByText } = await renderWithProviders(<AdminPlaylistsScreen />)
    const refreshControl = findRefreshControl(await findByText('Плейлисты'))

    await act(async () => {
      await refreshControl.props.onRefresh()
    })

    await waitFor(() => expect(mockFindAll).toHaveBeenCalledTimes(2))
  })

  test('shows the create icon button in the header', async () => {
    mockFindAll.mockResolvedValue({ count: 0, playlists: [] })

    const { findByRole } = await renderWithProviders(<AdminPlaylistsScreen />)

    expect(await findByRole('button', { name: CREATE_BUTTON_LABEL })).toBeTruthy()
  })
})

describe('<AdminPlaylistsScreen> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  const createPlaylistItem = (id: string, title: string) =>
    playlistsMocks.getPlaylistControllerFindAllResponseMock({
      playlists: [
        {
          artwork: 'cover',
          cover: null,
          createdAt: '2024-01-01T00:00:00Z',
          description: 'Описание',
          durationSeconds: 0,
          id,
          preachers: [],
          sections: [],
          sermons: [],
          title,
        },
      ],
    }).playlists[0]

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    mockFindAll.mockResolvedValue({
      count: 2,
      playlists: [createPlaylistItem('p1', 'Первый'), createPlaylistItem('p2', 'Второй')],
    })
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves rows, skips the list on Tab and follows the admin page chain', async () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const { findByText } = await renderWithProviders(
      <>
        <AdminPlaylistsScreen />
        <FocusChainProbe slot='pageAction' node={pageActionNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    await findByText('Первый')
    await findByText('Второй')
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Второй').props.style,
    )?.backgroundColor

    expect(findRowedElement('Первый').props.tabIndex).toBe(0)
    expect(findRowedElement('Второй').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Первый').props.onFocus()
    })
    expect(StyleSheet.flatten(findRowedElement('Первый').props.style)?.backgroundColor).not.toBe(
      baseBackground,
    )
    expect(StyleSheet.flatten(findRowedElement('Второй').props.style)?.backgroundColor).toBe(
      baseBackground,
    )

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Второй').props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Второй').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Первый').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Первый').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Первый').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Первый').props.tabIndex).toBe(0)
      expect(findRowedElement('Второй').props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Первый').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
