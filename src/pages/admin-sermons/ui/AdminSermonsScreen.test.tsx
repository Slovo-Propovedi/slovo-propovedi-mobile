import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { sermonsMocks } from 'shared/api/generated'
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
import { AdminSermonsScreen } from './AdminSermonsScreen'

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
  sermonsApi: {
    getSermons: () => ({ sermonControllerFindAll: mockFindAll }),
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

const PAGE_SIZE = 20
const LIST_TEST_ID = 'admin-sermons-list'
const RETRY_LABEL = 'Повторить загрузку'
const CREATE_BUTTON_LABEL = 'Загрузить проповедь'
const WIDE_TOP_ACTIONS_TEST_ID = 'wide-top-actions'
const SCROLL_HOST_TYPES = new Set(['RCTScrollView', 'ScrollView'])
const WIDE_DIMENSIONS = { fontScale: 1, height: 800, width: 1024 }
const COMPACT_DIMENSIONS = { fontScale: 1, height: 390, width: 844 }

// Rendering the full admin list is heavy (~6s per test in isolation); under the
// 3-worker full-suite load a single render can outlast the 15s global timeout.
jest.setTimeout(30_000)

const mockUseWindowDimensions = jest.fn(() => WIDE_DIMENSIONS)

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockUseWindowDimensions(),
}))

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
const hasScrollAncestor = (element: TestInstance): boolean => {
  let current: null | TestInstance = element.parent

  while (current !== null) {
    if (SCROLL_HOST_TYPES.has(String(current.type))) return true
    current = current.parent
  }

  return false
}

// One faker sample is enough per page: generating a fresh DTO per row is slow.
const buildSermons = (count: number, prefix: string) => {
  const sample = sermonsMocks.getSermonControllerFindOneResponseMock()

  return Array.from({ length: count }, (_, index) => ({
    ...sample,
    id: `${prefix}${index}`,
    title: `${prefix} ${index}`,
  }))
}

describe('<AdminSermonsScreen>', () => {
  // Async queries are awaited OUTSIDE act: RNTL's `findBy*` runs `waitFor`,
  // which disables IS_REACT_ACT_ENVIRONMENT for its whole run while an
  // enclosing act still holds React's act queue open. A state update landing
  // in that window (e.g. the search debounce timer) is reported as an act
  // race. Resolve the element first, then act on the interaction.
  beforeEach(() => {
    jest.clearAllMocks()
    mockTopInset = 24
    mockLeftInset = 0
    resetInsetsCacheForTests()
    mockUseWindowDimensions.mockReturnValue(WIDE_DIMENSIONS)
  })

  test('leaves the safe-area padding to the inset-sync wrapper', async () => {
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })
    mockLeftInset = 8

    const { getByText } = await renderWithProviders(<AdminSermonsScreen />)

    expect(getByText('INSET_EDGES:top|left|right')).toBeTruthy()
    expect(rootPadding('paddingTop')).toBe(0)
    expect(rootPadding('paddingLeft')).toBe(0)
  })

  test('renders sermons with the preacher subtitle and media badges', async () => {
    const sermon = sermonsMocks.getSermonControllerFindAllResponseMock({
      sermons: [
        {
          artist: 'Иоанн',
          artwork: 'cover',
          audioUrl: 'audio.mp3',
          book: 'Иоанна',
          chapter: 3,
          cover: null,
          createdAt: '2024-01-01T12:00:00',
          description: 'Описание',
          duration: null,
          id: 's1',
          playlists: [],
          preachers: [],
          textFileUrl: null,
          title: 'Сила веры',
          verse: 16,
          youtubeUrl: null,
        },
      ],
    })
    mockFindAll.mockResolvedValue(sermon)

    const { findByText } = await renderWithProviders(<AdminSermonsScreen />)

    expect(await findByText('Сила веры')).toBeTruthy()
    expect(await findByText('Иоанн · Иоанна 3:16 · 1 января 2024')).toBeTruthy()
    expect(await findByText('аудио')).toBeTruthy()
  })

  test('navigates to the detail screen on row press', async () => {
    mockFindAll.mockResolvedValue(
      sermonsMocks.getSermonControllerFindAllResponseMock({
        sermons: [
          {
            artist: 'Иоанн',
            artwork: 'cover',
            audioUrl: null,
            book: null,
            chapter: null,
            cover: null,
            createdAt: '2024-01-01T00:00:00Z',
            description: 'Описание',
            duration: null,
            id: 's1',
            playlists: [],
            preachers: [],
            textFileUrl: null,
            title: 'Сила веры',
            verse: null,
            youtubeUrl: null,
          },
        ],
      }),
    )

    const { findByText } = await renderWithProviders(<AdminSermonsScreen />)

    const row = await findByText('Сила веры')
    await act(async () => {
      await fireEvent.press(row)
    })

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        params: { id: 's1' },
        pathname: '/admin/sermons/[id]',
      }),
    )
  })

  test('navigates to the create screen from the header button', async () => {
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })

    const { findByLabelText } = await renderWithProviders(<AdminSermonsScreen />)

    const createButton = await findByLabelText(CREATE_BUTTON_LABEL)
    await act(async () => {
      await fireEvent.press(createButton)
    })

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/admin/sermons/create'))
  })

  test('shows the empty state when there are no sermons', async () => {
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })

    const { findByText } = await renderWithProviders(<AdminSermonsScreen />)

    expect(await findByText('Проповедей пока нет')).toBeTruthy()
  })

  test('shows skeleton rows in the list area while the first page loads', async () => {
    mockFindAll.mockReturnValue(new Promise(() => undefined))

    const { findAllByTestId, findByText } = await renderWithProviders(<AdminSermonsScreen />)

    // Header stays visible; only the list body is a placeholder.
    expect(await findByText('Проповеди')).toBeTruthy()
    expect((await findAllByTestId('admin-skeleton-row')).length).toBeGreaterThan(0)
  })

  test('reloads the list sorted by title when picked from the sort select', async () => {
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })

    const { findAllByText, findByText, unmount } = await renderWithProviders(<AdminSermonsScreen />)

    const currentSort = await findByText('По дате')
    await act(async () => {
      await fireEvent.press(currentSort)
    })

    const titleOption = (await findAllByText('По названию'))[0]
    await act(async () => {
      await fireEvent.press(titleOption)
    })

    await waitFor(() =>
      expect(mockFindAll).toHaveBeenLastCalledWith(
        expect.objectContaining({ order: 'asc', sort: 'title' }),
      ),
    )

    await unmount()
  })

  test('reloads the first page when pulled to refresh', async () => {
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })

    const { findByText, getByTestId } = await renderWithProviders(<AdminSermonsScreen />)
    await findByText('Проповеди')

    const { onRefresh } = getByTestId(LIST_TEST_ID).props.refreshControl.props
    await act(async () => {
      await onRefresh()
    })

    await waitFor(() => expect(mockFindAll).toHaveBeenCalledTimes(2))
  })

  test('shows a retry row after a failed loadMore and clears it on a successful retry', async () => {
    mockFindAll
      .mockResolvedValueOnce({
        count: PAGE_SIZE + 1,
        nextCursor: null,
        sermons: buildSermons(PAGE_SIZE, 'page'),
      })
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ count: 1, nextCursor: null, sermons: buildSermons(1, 'fresh') })

    const { findByText, getByTestId, queryByText, unmount } = await renderWithProviders(
      <AdminSermonsScreen />,
    )
    await findByText('page 0')

    await act(async () => {
      await fireEvent(getByTestId(LIST_TEST_ID), 'onEndReached')
    })

    const retryRow = await findByText(RETRY_LABEL)
    await act(async () => {
      await fireEvent.press(retryRow)
    })

    await waitFor(() => expect(queryByText(RETRY_LABEL)).toBeNull())
    // The appended row is beyond FlatList's initial window, so assert the count
    // (sermons.length) instead of the off-screen title.
    expect(await findByText('Всего: 21')).toBeTruthy()

    await unmount()
  })

  test('shows the upload icon button in the header', async () => {
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })

    const { findByRole } = await renderWithProviders(<AdminSermonsScreen />)

    expect(await findByRole('button', { name: CREATE_BUTTON_LABEL })).toBeTruthy()
  })

  test('floats the create action in the fixed top-right slot in the wide layout', async () => {
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })

    const { getByLabelText, getByTestId } = await renderWithProviders(<AdminSermonsScreen />)

    const overlay = getByTestId(WIDE_TOP_ACTIONS_TEST_ID)

    expect(within(overlay).getByLabelText(CREATE_BUTTON_LABEL)).toBeTruthy()
    expect(hasScrollAncestor(getByLabelText(CREATE_BUTTON_LABEL))).toBe(false)
  })

  test('keeps the create action in the list header in the compact layout', async () => {
    mockUseWindowDimensions.mockReturnValue(COMPACT_DIMENSIONS)
    mockFindAll.mockResolvedValue({ count: 0, nextCursor: null, sermons: [] })

    const { getByLabelText, queryByTestId } = await renderWithProviders(<AdminSermonsScreen />)

    expect(queryByTestId(WIDE_TOP_ACTIONS_TEST_ID)).toBeNull()
    expect(hasScrollAncestor(getByLabelText(CREATE_BUTTON_LABEL))).toBe(true)
  })
})

describe('<AdminSermonsScreen> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    mockFindAll.mockResolvedValue({
      count: 2,
      nextCursor: null,
      sermons: buildSermons(2, 'row'),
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
        <AdminSermonsScreen />
        <FocusChainProbe slot='pageAction' node={pageActionNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    await findByText('row 0')
    await findByText('row 1')
    const first = findRowedElement('row 0')
    const second = findRowedElement('row 1')
    const baseBackground = StyleSheet.flatten(second.props.style)?.backgroundColor

    expect(first.props.tabIndex).toBe(0)
    expect(second.props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      first.props.onFocus()
    })
    expect(StyleSheet.flatten(findRowedElement('row 0').props.style)?.backgroundColor).not.toBe(
      baseBackground,
    )
    expect(StyleSheet.flatten(findRowedElement('row 1').props.style)?.backgroundColor).toBe(
      baseBackground,
    )

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('row 1').props.tabIndex).toBe(0)
    expect(findRowedElement('row 0').props.tabIndex).toBe(-1)

    await pressListFocusKey('ArrowUp')
    expect(findRowedElement('row 0').props.tabIndex).toBe(0)

    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('row 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('row 0').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('row 0').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('row 0').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('row 0').props.tabIndex).toBe(0)
      expect(findRowedElement('row 1').props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('row 0').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
