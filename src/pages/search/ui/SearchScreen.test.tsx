import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { searchQueryAtom } from 'features/sermon-search'
import { distinctValuesAtom } from 'features/sermon-search/model-distinctValues'
import { useFeatureFlag } from 'entities/feature-flags'
import { type PreacherItem } from 'entities/preacher'
import { searchHistoryAtom } from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { preachersMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { createKeyDownEvent, installFakeDom } from 'shared/lib/testing'
import { renderWithProviders } from 'shared/mocks'
import { advanceMorphFrames } from 'shared/mocks/morphFrames'
import { showInfo } from 'shared/model/info-dialog'
import { isBarCollapsedAtom, setBarCollapsed } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { type PagedSearch } from '../lib/pagedGroup'
import { usePagedSearch } from '../lib/usePagedSearch'
import { submittedSearchQueryAtom } from '../model/searchSession'
import { PillTabs } from './PillTabs'
import { SearchScreen } from './SearchScreen'

const mockUsePagedSearch = usePagedSearch as jest.MockedFunction<typeof usePagedSearch>
const mockUseFeatureFlag = useFeatureFlag as jest.MockedFunction<typeof useFeatureFlag>
const mockShowInfo = showInfo as jest.MockedFunction<typeof showInfo>

// Pin the window explicitly: the screen now resolves the wide layout from it, so
// the compact cases must render against an explicit phone-sized window and the
// wide cases switch it to a tablet-sized one.
const COMPACT_DIMENSIONS = { fontScale: 1, height: 844, width: 390 }
const WIDE_DIMENSIONS = { fontScale: 1, height: 800, width: 1024 }

let mockDimensions = COMPACT_DIMENSIONS
// The gutter every real track row received on its last render; the row itself is
// replaced by a text stub, so the gutter is asserted at this seam.
let mockTrackRowGutter: number | undefined

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockDimensions,
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  usePathname: () => '/search',
}))

jest.mock('../lib/usePagedSearch', () => ({
  usePagedSearch: jest.fn(),
}))

// Spy on the real component: the screen's contract with the select is the props
// it passes (which variant), while rendering behavior stays the real one.
jest.mock('./PillTabs', () => {
  const actual = jest.requireActual('./PillTabs')

  return { ...actual, PillTabs: jest.fn(actual.PillTabs) }
})

jest.mock('entities/feature-flags', () => ({
  useFeatureFlag: jest.fn(() => false),
}))

jest.mock('shared/model/info-dialog', () => ({
  showInfo: jest.fn(),
}))

jest.mock('features/onboarding', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    OnboardingTarget: ({ children, id }: { children: ReactElement; id?: string }) => (
      <>
        {id === undefined ? null : <Text>{`ONBOARDING_TARGET:${id}`}</Text>}
        {children}
      </>
    ),
  }
})

jest.mock('entities/player', () => ({
  usePlayNewSermon: jest.fn(),
}))

// The page field fetches the distinct values for its suggestions on open; keep
// that request offline so the screen test never leaves a pending socket.
jest.mock('shared/api', () => ({
  mapAllSermonsResponse: jest.fn(),
  sermonsApi: {
    getSermons: () => ({
      sermonControllerFindAll: jest.fn(),
      sermonControllerGetDistinctValues: jest
        .fn()
        .mockResolvedValue({ artists: [], books: [], preachers: [] }),
    }),
  },
}))

jest.mock('entities/offline-cache', () => ({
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

const mockSermonRowFocus = new Map<string, ListFocusGate | undefined>()

jest.mock('entities/track-list', () => {
  const { Text, View } = jest.requireActual('react-native')

  const TracksListItem = (props: {
    listFocus?: ListFocusGate
    onPress: () => void
    renderFavoriteButton?: (button: ReactElement) => ReactElement
    rowGutter?: number
    title: string
  }) => {
    mockTrackRowGutter = props.rowGutter
    mockSermonRowFocus.set(props.title, props.listFocus)

    return (
      <View
        ref={props.listFocus?.rowRef}
        onFocus={props.listFocus?.onFocus}
        tabIndex={props.listFocus?.tabIndex}
      >
        <Text onPress={props.onPress}>{props.title}</Text>
        {props.renderFavoriteButton?.(<Text>heart</Text>)}
      </View>
    )
  }
  TracksListItem.Skeleton = () => <View testID='tracks-list-item-skeleton' />
  const TracksListSkeleton = () => <View testID='tracks-list-skeleton' />

  return {
    ...jest.requireActual('entities/track-list'),
    TracksListItem,
    TracksListSkeleton,
  }
})

jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: jest.fn(() => []),
  useHistoryProgressMap: jest.fn(() => new Map()),
  useHistorySermonIds: jest.fn(() => new Set()),
}))

const RECENT_SEARCHES_TITLE = 'Недавние поиски'
const RESULTS_HINT = 'по результатам'
const SUGGESTIONS_HINT = 'по подсказкам'
const BOTH_HINT = 'по подсказкам и результатам'
const LIST_FOCUS_SELECTOR = '[data-testid="search-list-region"] [data-list-focus-stop]'
const SUBMITTED_LABEL = /в Слушать/
const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'
const READ_PLACEHOLDER = 'Раздел «Читать» скоро появится'
const GROUP_TABS_ID = 'search-group-tabs'
const TITLE_BLOCK_ID = 'search-title-block'
const SCOPE_BLOCK_ID = 'search-scope-block'
const FIELD_ROW_ID = 'search-field-row'
const TITLE_BLOCK_HEIGHT = 48
// The scope row: the 40pt glass track plus its 4/8 row paddings.
const SCOPE_BLOCK_HEIGHT = 52
const CATEGORY_ROW_HEIGHT = 44
const CLEAR_LABEL = 'Очистить'
const CANCEL_LABEL = 'Отмена'
const FIELD_CANCEL_LABEL = 'Закрыть поиск'
const CLEAR_DIALOG_TITLE = 'Очистить историю поиска?'
const SUGGESTION_HINT = preachersMocks.getPreacherControllerFindOneResponseMock({
  avatar: null,
  name: 'Иван Златоуст',
})
const SUGGESTION_LABEL = `${SUGGESTION_HINT.name}, проповедник`
const ARTIST_HINTS = [
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: null,
    name: 'Откровение',
  }),
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: null,
    name: 'Откровение Иоанна',
  }),
]
const ARTIST_ROW = `${ARTIST_HINTS[0].name}, проповедник`
const SECOND_ARTIST_ROW = `${ARTIST_HINTS[1].name}, проповедник`
const BOOK = 'Матфея'
const BOOK_LABEL = `${BOOK}, книга`

const withPreachers = (preachers: PreacherItem[]) => ({
  artists: [],
  books: [],
  preachers,
})

const SERMON: SermonData = {
  artist: 'Иван',
  artwork: null,
  audioUrl: 'https://example.com/sermon.mp3',
  id: 'sermon-1',
  title: 'Проповедь о вере',
}

const SECOND_SERMON: SermonData = {
  ...SERMON,
  id: 'sermon-2',
  title: 'Проповедь о любви',
}

const PLAYLIST = {
  artwork: null,
  description: 'Описание',
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист веры',
}

const PREACHER = preachersMocks.getPreacherControllerFindOneResponseMock({
  avatar: null,
  name: 'Иван',
})

const createGroup = <T,>(items: T[]) => ({
  hasMore: false,
  isLoading: false,
  isLoadingMore: false,
  items,
  loadMore: jest.fn(),
})

const createPaged = (overrides: Partial<PagedSearch> = {}): PagedSearch => ({
  playlists: createGroup([]),
  preachers: createGroup([]),
  sermons: createGroup([]),
  ...overrides,
})

// Props the screen handed to the real <PillTabs>: `variant` is the styling
// contract, so find the call whose items contain the given key.
const getTabsProps = (itemKey: string) =>
  jest
    .mocked(PillTabs)
    .mock.calls.map(([props]) => props)
    .find(props => props.items.some(item => item.key === itemKey))

// Vertical list surfaces of the page opt into tap-through and dismiss the
// keyboard on drag: the page poses are focus-invariant, so blurring mid-scroll
// never changes the layout. The horizontal pill rows are excluded: they opt into
// tap-through too, but a sideways drag should keep the keyboard up.
const getScrollables = () =>
  screen.root?.queryAll(
    instance =>
      instance.props.keyboardShouldPersistTaps === 'handled' && instance.props.horizontal !== true,
  ) ?? []

// Depth-first render order: lets a test assert that the page field sits above
// the scope select and the results select, without depending on host-specific
// layout APIs.
const findNodeIndex = (predicate: (node: TestInstance) => boolean) =>
  (screen.root?.queryAll(() => true) ?? []).findIndex(predicate)

const getFieldIndex = () => findNodeIndex(node => node.props.placeholder === SEARCH_PLACEHOLDER)

const getScopeTabsIndex = () => findNodeIndex(node => node.props.testID === 'pill-tabs-stretch-row')

const getResultsTabsIndex = () => findNodeIndex(node => node.props.testID === GROUP_TABS_ID)

// Both morph rows stay mounted; the collapsed one is aria-hidden, which RNTL
// hides from queries, so style assertions opt into hidden elements.
const getScopeBlock = () => screen.getByTestId(SCOPE_BLOCK_ID, { includeHiddenElements: true })

const getGroupTabs = () => screen.getByTestId(GROUP_TABS_ID, { includeHiddenElements: true })

const focusField = async () => {
  await act(async () => {
    fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
  })
}

const blurField = async () => {
  await act(async () => {
    fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'blur')
  })
}

const submitField = async () => {
  await act(async () => {
    fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'submitEditing')
  })
}

// Mirrors browser focusin/focusout on the fake document: the chip's selector
// only matches when focus sits on a stop inside the search list region.
const focusSearchList = async (dom: ReturnType<typeof installFakeDom>, isInside: boolean) => {
  Object.defineProperty(dom.document, 'activeElement', {
    configurable: true,
    value: {
      closest: (selector: string) => (isInside && selector === LIST_FOCUS_SELECTOR ? {} : null),
    },
    writable: true,
  })
  await act(async () => {
    dom.document.getListeners(isInside ? 'focusin' : 'focusout').forEach(listener => listener())
  })
}

const findOverlayStyle = (node: unknown): Record<string, unknown> | undefined => {
  let current = node as {
    parent?: unknown
    props?: { style?: StyleProp<ViewStyle> }
  } | null
  while (current) {
    const style = StyleSheet.flatten(current.props?.style) as Record<string, unknown> | undefined
    if (style?.position === 'absolute') return style
    current = current.parent as typeof current
  }
  return undefined
}

const renderScreen = async ({
  distinctValues,
  focused = false,
  history,
  paged = createPaged(),
  query = '',
  readEnabled = false,
  submitted = false,
}: {
  distinctValues?: { artists: string[]; books: string[]; preachers: PreacherItem[] }
  focused?: boolean
  history?: SermonData[]
  paged?: PagedSearch
  query?: string
  readEnabled?: boolean
  submitted?: boolean
} = {}) => {
  // Each test pins its own fresh context; the browser-only multi-context
  // warning is noise when the test installs the fake DOM.
  const ctx = createCtx({ restrictMultipleContexts: false })
  searchQueryAtom(ctx, query)
  submittedSearchQueryAtom(ctx, submitted ? query : null)
  if (distinctValues) distinctValuesAtom(ctx, distinctValues)
  if (history) searchHistoryAtom(ctx, history.map(historyEntry))
  mockUsePagedSearch.mockReturnValue(paged)
  mockUseFeatureFlag.mockReturnValue(readEnabled)

  const onSermonPress = jest.fn()
  const onPlaylistPress = jest.fn()
  const onAddToPlaylist = jest.fn()
  const onPreacherPress = jest.fn()

  const buildElement = () => (
    <SearchScreen
      onSermonPress={onSermonPress}
      onAddToPlaylist={onAddToPlaylist}
      onPlaylistPress={onPlaylistPress}
      onPreacherPress={onPreacherPress}
    />
  )
  const result = await renderWithProviders(buildElement(), { ctx })

  // Focus is local field state now: seed it through the real focus handler
  // instead of a retired atom.
  if (focused) await focusField()

  return {
    ...result,
    buildElement,
    ctx,
    onAddToPlaylist,
    onPlaylistPress,
    onPreacherPress,
    onSermonPress,
  }
}

const historyEntry = (sermon: SermonData): { savedAt: number; sermon: AudioPlayerData } => ({
  savedAt: 1,
  sermon: { ...sermon, audioUrl: sermon.audioUrl ?? '' },
})

describe('<SearchScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseFeatureFlag.mockReturnValue(false)
    mockDimensions = COMPACT_DIMENSIONS
    mockTrackRowGutter = undefined
    mockSermonRowFocus.clear()
  })

  test('shows the title, scope pills and recents when the field is blurred with an empty query', async () => {
    await renderScreen({ history: [SERMON] })

    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeSelected()
    expect(screen.getByRole('button', { name: 'Читать' })).toBeTruthy()
    expect(screen.getByText(RECENT_SEARCHES_TITLE)).toBeTruthy()
    expect(screen.getByText(SERMON.title)).toBeTruthy()
  })

  test('renders the scope tabs under the search field on the main page', async () => {
    await renderScreen({ history: [SERMON] })

    const fieldIndex = getFieldIndex()

    expect(fieldIndex).toBeGreaterThanOrEqual(0)
    expect(fieldIndex).toBeLessThan(getScopeTabsIndex())
  })

  test('renders the search field above the results content', async () => {
    await renderScreen({
      focused: true,
      paged: createPaged({ sermons: createGroup([SERMON]) }),
      query: 'вера',
      submitted: true,
    })

    const fieldIndex = getFieldIndex()

    expect(fieldIndex).toBeGreaterThanOrEqual(0)
    expect(fieldIndex).toBeLessThan(getResultsTabsIndex())
  })

  test('wraps the first sermon result heart in its non-touch onboarding target', async () => {
    await renderScreen({
      focused: true,
      paged: createPaged({ sermons: createGroup([SERMON]) }),
      query: 'вера',
      submitted: true,
    })

    expect(screen.getByText('ONBOARDING_TARGET:search-results.first-sermon-favorite')).toBeTruthy()
  })

  test('routes typing in the page field through the search query atom', async () => {
    const { ctx } = await renderScreen()

    await fireEvent.changeText(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'вера')

    expect(ctx.get(searchQueryAtom)).toBe('вера')
  })

  test('expands the collapsed bar when the page field takes focus', async () => {
    const { ctx } = await renderScreen()

    await act(async () => {
      setBarCollapsed(ctx, true)
    })
    expect(ctx.get(isBarCollapsedAtom)).toBe(true)

    await focusField()

    expect(ctx.get(isBarCollapsedAtom)).toBe(false)
  })

  test('shows the title, scope pills and recents while the field is focused with an empty query', async () => {
    await renderScreen({ focused: true, history: [SERMON] })

    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeSelected()
    expect(screen.getByRole('button', { name: 'Читать' })).toBeTruthy()
    expect(screen.getByText(RECENT_SEARCHES_TITLE)).toBeTruthy()
    expect(screen.getByText(SERMON.title)).toBeTruthy()
  })

  test('keeps the page a small gap below the top safe area', async () => {
    await renderScreen({ focused: true })

    const container = screen.root?.queryAll(instance => {
      const flat = StyleSheet.flatten(instance.props.style)

      return flat?.flex === 1 && flat?.paddingTop === INDENTS.low
    })[0]

    expect(container).toBeDefined()
  })

  test('shows group pills and the selected group results for a submitted query', async () => {
    const { onSermonPress } = await renderScreen({
      focused: true,
      paged: createPaged({ sermons: createGroup([SERMON]) }),
      query: 'вера',
      submitted: true,
    })

    expect(screen.getByRole('button', { name: 'Проповеди' })).toBeSelected()
    expect(screen.getByRole('button', { name: 'Плейлисты' })).not.toBeSelected()
    expect(screen.queryByRole('header', { name: 'Поиск' })).toBeNull()
    expect(screen.getByText(SERMON.title)).toBeTruthy()

    await fireEvent.press(screen.getByText(SERMON.title))

    expect(onSermonPress).toHaveBeenCalledWith(expect.objectContaining({ id: SERMON.id }))
  })

  test('keeps the results visible when the field blurs with an active query', async () => {
    await renderScreen({
      paged: createPaged({ sermons: createGroup([SERMON]) }),
      query: 'вера',
      submitted: true,
    })

    expect(screen.queryByRole('header', { name: 'Поиск' })).toBeNull()
    expect(screen.getByText(SERMON.title)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Проповеди' })).toBeSelected()
  })

  test('switches the results group and forwards playlist presses', async () => {
    const { onPlaylistPress } = await renderScreen({
      focused: true,
      paged: createPaged({ playlists: createGroup([PLAYLIST]) }),
      query: 'вера',
      submitted: true,
    })

    await fireEvent.press(screen.getByRole('button', { name: 'Плейлисты' }))
    await fireEvent.press(screen.getByText(PLAYLIST.title))

    expect(onPlaylistPress).toHaveBeenCalledWith(expect.objectContaining({ id: PLAYLIST.id }))
  })

  test('keeps the category row tappable while the keyboard is up', async () => {
    await renderScreen({
      focused: true,
      paged: createPaged({ playlists: createGroup([PLAYLIST]) }),
      query: 'вера',
      submitted: true,
    })

    // The group row is the only pill row that is a horizontal ScrollView. Its
    // default `keyboardShouldPersistTaps='never'` makes the ScrollView capture
    // the first tap while the field is focused, dismiss the keyboard and swallow
    // the press — the category never changes until the user taps again.
    const groupRow = screen.root
      ?.queryAll(instance => instance.props.testID === 'pill-tabs-scroll')
      .find(instance => instance.props.keyboardShouldPersistTaps !== undefined)

    expect(groupRow?.props.keyboardShouldPersistTaps).toBe('handled')

    await fireEvent.press(screen.getByRole('button', { name: 'Плейлисты' }))

    expect(screen.getByRole('button', { name: 'Плейлисты' })).toBeSelected()
    expect(screen.getByText(PLAYLIST.title)).toBeTruthy()
  })

  test('opens the preacher screen for a pressed preacher', async () => {
    const { onPreacherPress } = await renderScreen({
      focused: true,
      paged: createPaged({ preachers: createGroup([PREACHER]) }),
      query: 'вера',
      submitted: true,
    })

    await fireEvent.press(screen.getByRole('button', { name: 'Проповедники' }))
    await fireEvent.press(screen.getByText(PREACHER.name))

    expect(onPreacherPress).toHaveBeenCalledWith({
      identity: { avatar: PREACHER.avatar, id: PREACHER.id, name: PREACHER.name },
      preacher: PREACHER.id,
    })
  })

  test('keeps the scope pill and shows in-flow suggestions while typing an unsubmitted query', async () => {
    await renderScreen({ distinctValues: withPreachers([SUGGESTION_HINT]) })
    await focusField()

    await fireEvent.changeText(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'иван')

    expect(screen.getByRole('button', { name: 'Слушать' })).toBeTruthy()
    expect(screen.getByRole('button', { name: SUGGESTION_LABEL })).toBeTruthy()
    // The group tabs stay hidden until the query is submitted.
    expect(screen.queryByRole('button', { name: 'Проповеди' })).toBeNull()
  })

  test('opens the preacher page by uuid from a tapped suggestion', async () => {
    const { ctx, onPreacherPress } = await renderScreen({
      distinctValues: withPreachers([SUGGESTION_HINT]),
    })
    await focusField()
    await fireEvent.changeText(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'иван')

    await fireEvent.press(screen.getByRole('button', { name: SUGGESTION_LABEL }))

    expect(onPreacherPress).toHaveBeenCalledWith({
      identity: {
        avatar: SUGGESTION_HINT.avatar,
        id: SUGGESTION_HINT.id,
        name: SUGGESTION_HINT.name,
      },
      preacher: SUGGESTION_HINT.id,
    })
    expect(ctx.get(searchQueryAtom)).toBe('иван')
    expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
    expect(getScopeBlock()).toHaveStyle({ height: SCOPE_BLOCK_HEIGHT })
  })

  test('fills the query from a book suggestion without submitting or leaving the field', async () => {
    const { ctx } = await renderScreen({
      distinctValues: { artists: [], books: [BOOK], preachers: [] },
    })
    await focusField()
    await fireEvent.changeText(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'мат')

    await fireEvent.press(screen.getByRole('button', { name: BOOK_LABEL }))

    expect(ctx.get(searchQueryAtom)).toBe(BOOK)
    expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
    expect(getScopeBlock()).toHaveStyle({ height: SCOPE_BLOCK_HEIGHT })
  })

  test('caps the title font scale so the fixed morph height keeps the header inside', async () => {
    await renderScreen({ history: [SERMON] })

    expect(screen.getByRole('header', { name: 'Поиск' }).props.maxFontSizeMultiplier).toBe(1.2)
  })

  test('folds the page title away once the query reaches the results threshold', async () => {
    const { ctx } = await renderScreen({ focused: true, history: [SERMON] })

    expect(screen.getByTestId(TITLE_BLOCK_ID)).toHaveStyle({
      height: TITLE_BLOCK_HEIGHT,
      opacity: 1,
    })

    await act(async () => {
      searchQueryAtom(ctx, 'вера')
    })
    await act(async () => {
      advanceMorphFrames()
    })

    expect(screen.queryByTestId(TITLE_BLOCK_ID)).toBeNull()
    // The scope pill is driven by the submitted pose, not by the query length.
    expect(getScopeBlock()).toHaveStyle({
      height: SCOPE_BLOCK_HEIGHT,
      opacity: 1,
    })
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeTruthy()
  })

  test('keeps the title half folded on an intermediate morph frame', async () => {
    const { buildElement, ctx, rerender } = await renderScreen({ focused: true })

    await act(async () => {
      searchQueryAtom(ctx, 'вера')
    })
    await act(async () => {
      advanceMorphFrames(1, 50)
    })
    await act(async () => {
      rerender(buildElement())
    })

    const titleStyle = StyleSheet.flatten(screen.getByTestId(TITLE_BLOCK_ID).props.style)

    expect(titleStyle.height).toBeGreaterThan(0)
    expect(titleStyle.height).toBeLessThan(TITLE_BLOCK_HEIGHT)
  })

  test('morphs the scope pill into the group tabs on submit', async () => {
    const { ctx } = await renderScreen({ query: 'вера' })

    expect(getScopeBlock()).toHaveStyle({
      height: SCOPE_BLOCK_HEIGHT,
      opacity: 1,
    })
    expect(getGroupTabs()).toHaveStyle({ height: 0, opacity: 0 })

    await submitField()
    await act(async () => {
      advanceMorphFrames()
    })

    expect(ctx.get(submittedSearchQueryAtom)).toBe('вера')
    expect(getScopeBlock()).toHaveStyle({ height: 0, opacity: 0 })
    expect(getGroupTabs()).toHaveStyle({
      height: CATEGORY_ROW_HEIGHT,
      opacity: 1,
    })
    expect(screen.queryByRole('button', { name: 'Слушать' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Проповеди' })).toBeSelected()
  })

  test('hides the suggestions once the query is submitted', async () => {
    await renderScreen({ distinctValues: withPreachers([SUGGESTION_HINT]), query: 'вера' })
    await focusField()
    await fireEvent.changeText(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'иван')

    expect(screen.getByRole('button', { name: SUGGESTION_LABEL })).toBeTruthy()

    await submitField()

    expect(screen.queryByRole('button', { name: SUGGESTION_LABEL })).toBeNull()
  })

  test('keeps the suggestions across a blur and restores them when a submitted query is edited', async () => {
    await renderScreen({
      distinctValues: withPreachers([SUGGESTION_HINT]),
      query: 'иван',
    })

    await focusField()
    await blurField()

    expect(screen.getByRole('button', { name: SUGGESTION_LABEL })).toBeTruthy()

    await focusField()
    await submitField()

    expect(screen.queryByRole('button', { name: SUGGESTION_LABEL })).toBeNull()

    await fireEvent.changeText(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'ива')

    expect(screen.getByRole('button', { name: SUGGESTION_LABEL })).toBeTruthy()

    await fireEvent.changeText(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), '')

    expect(screen.queryByRole('button', { name: SUGGESTION_LABEL })).toBeNull()
  })

  test('shows the floating results hint only while focus is inside the submitted list', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const dom = installFakeDom()
    try {
      const { ctx } = await renderScreen({
        focused: true,
        paged: createPaged({ sermons: createGroup([SERMON]) }),
        query: 'вера',
        submitted: true,
      })

      await act(async () => {
        isKeyboardFocusAtom(ctx, true)
      })

      expect(screen.queryByText(RESULTS_HINT)).toBeNull()

      await focusSearchList(dom, true)
      expect(screen.getByText(RESULTS_HINT)).toBeTruthy()
      expect(findOverlayStyle(screen.getByText(RESULTS_HINT))).toMatchObject({
        position: 'absolute',
      })

      await focusSearchList(dom, false)
      expect(screen.queryByText(RESULTS_HINT)).toBeNull()
    } finally {
      dom.restore()
      restorePlatform.restore()
    }
  })

  test('never shows the hint chip from pointer focus even inside the list', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const dom = installFakeDom()
    try {
      const { ctx } = await renderScreen({
        focused: true,
        paged: createPaged({ sermons: createGroup([SERMON]) }),
        query: 'вера',
        submitted: true,
      })

      await focusSearchList(dom, true)
      expect(screen.queryByText(RESULTS_HINT)).toBeNull()

      await act(async () => {
        isKeyboardFocusAtom(ctx, true)
      })
      expect(screen.getByText(RESULTS_HINT)).toBeTruthy()

      await act(async () => {
        isKeyboardFocusAtom(ctx, false)
      })
      expect(screen.queryByText(RESULTS_HINT)).toBeNull()
    } finally {
      dom.restore()
      restorePlatform.restore()
    }
  })

  test('shows the hint chip while typing only after focus enters the unified list, then follows the rendered sections', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const dom = installFakeDom()
    try {
      const { ctx } = await renderScreen({
        distinctValues: withPreachers([SUGGESTION_HINT]),
        focused: true,
        paged: createPaged({ sermons: createGroup([SERMON]) }),
      })
      await act(async () => {
        isKeyboardFocusAtom(ctx, true)
      })
      const field = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

      await fireEvent.changeText(field, 'иван')

      expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
      expect(screen.queryByText(BOTH_HINT)).toBeNull()

      await focusSearchList(dom, true)
      expect(screen.getByText(BOTH_HINT)).toBeTruthy()

      await focusSearchList(dom, false)
      expect(screen.queryByText(BOTH_HINT)).toBeNull()

      await submitField()
      await act(async () => {
        advanceMorphFrames()
      })

      expect(ctx.get(submittedSearchQueryAtom)).toBe('иван')
      expect(screen.queryByText(RESULTS_HINT)).toBeNull()

      await focusSearchList(dom, true)
      expect(screen.getByText(RESULTS_HINT)).toBeTruthy()

      await fireEvent.changeText(field, '')

      expect(screen.queryByText(RESULTS_HINT)).toBeNull()
    } finally {
      dom.restore()
      restorePlatform.restore()
    }
  })

  test('shows no hint chip while typing at any query length until focus enters the list', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const dom = installFakeDom()
    try {
      // The persisted search history is shared across tests in this file; an
      // empty history and no matching suggestions are the real first-keystroke
      // state for a fresh session.
      await AsyncStorage.clear()
      const { ctx } = await renderScreen({ focused: true })
      await act(async () => {
        isKeyboardFocusAtom(ctx, true)
      })
      const field = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

      await fireEvent.changeText(field, 'в')
      expect(screen.queryByText(SUGGESTIONS_HINT)).toBeNull()

      await fireEvent.changeText(field, 'ве')
      expect(screen.queryByText(SUGGESTIONS_HINT)).toBeNull()

      mockUsePagedSearch.mockReturnValue(createPaged({ sermons: createGroup([SERMON]) }))
      await fireEvent.changeText(field, 'вера')

      expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
      expect(screen.queryByText(RESULTS_HINT)).toBeNull()

      await focusSearchList(dom, true)
      expect(screen.getByText(RESULTS_HINT)).toBeTruthy()
    } finally {
      dom.restore()
      restorePlatform.restore()
    }
  })

  test('shows the submitted query with its scope on the blurred field', async () => {
    await renderScreen({ focused: true, query: 'вера', submitted: true })

    await blurField()

    expect(screen.getByText(SUBMITTED_LABEL, { includeHiddenElements: true })).toBeTruthy()
  })

  test('ignores a submit below the results threshold', async () => {
    const { ctx } = await renderScreen({ query: 'ве' })

    await submitField()
    await act(async () => {
      advanceMorphFrames()
    })

    expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
    expect(getScopeBlock()).toHaveStyle({
      height: SCOPE_BLOCK_HEIGHT,
      opacity: 1,
    })
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeTruthy()
  })

  test('un-submits and brings the scope pill back when the query changes', async () => {
    const { ctx } = await renderScreen({ query: 'вера', submitted: true })

    await act(async () => {
      searchQueryAtom(ctx, 'вер')
    })
    await act(async () => {
      advanceMorphFrames()
    })

    expect(getScopeBlock()).toHaveStyle({
      height: SCOPE_BLOCK_HEIGHT,
      opacity: 1,
    })
    expect(getGroupTabs()).toHaveStyle({ height: 0, opacity: 0 })
    expect(screen.queryByRole('button', { name: 'Проповеди' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeTruthy()
  })

  test('does not replay the submitted pose when a cleared query is retyped', async () => {
    const { ctx } = await renderScreen({ query: 'вера', submitted: true })

    await act(async () => {
      searchQueryAtom(ctx, '')
    })
    await act(async () => {
      advanceMorphFrames()
    })

    // Clearing drops the committed query, so retyping the same text starts a
    // fresh unsubmitted search instead of morphing straight to categories.
    expect(ctx.get(submittedSearchQueryAtom)).toBeNull()

    await act(async () => {
      searchQueryAtom(ctx, 'вера')
    })
    await act(async () => {
      advanceMorphFrames()
    })

    expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
    expect(getScopeBlock()).toHaveStyle({ height: SCOPE_BLOCK_HEIGHT, opacity: 1 })
    expect(getGroupTabs()).toHaveStyle({ height: 0, opacity: 0 })
    expect(screen.queryByRole('button', { name: 'Проповеди' })).toBeNull()
  })

  test('returns to the main pose when the cancel circle clears a submitted query', async () => {
    const { ctx } = await renderScreen({ history: [SERMON], query: 'вера', submitted: true })

    await fireEvent.press(screen.getByLabelText(FIELD_CANCEL_LABEL))
    await act(async () => {
      advanceMorphFrames()
    })

    expect(ctx.get(searchQueryAtom)).toBe('')
    expect(ctx.get(submittedSearchQueryAtom)).toBeNull()
    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(getScopeBlock()).toHaveStyle({ height: SCOPE_BLOCK_HEIGHT, opacity: 1 })
    expect(getGroupTabs()).toHaveStyle({ height: 0, opacity: 0 })
  })

  test('unfolds the group tabs from under the field after submit', async () => {
    const { buildElement, rerender } = await renderScreen({ query: 'вера' })

    await submitField()

    // First frame: categories exist below the field but are still folded away.
    expect(getGroupTabs()).toHaveStyle({ height: 0, opacity: 0 })
    expect(getFieldIndex()).toBeLessThan(getResultsTabsIndex())

    await act(async () => {
      advanceMorphFrames(1, 60)
    })
    await act(async () => {
      rerender(buildElement())
    })

    // The pills wait until the scope track has mostly folded.
    expect(getGroupTabs()).toHaveStyle({ height: 0 })

    await act(async () => {
      advanceMorphFrames()
    })

    expect(getGroupTabs()).toHaveStyle({
      height: CATEGORY_ROW_HEIGHT,
      opacity: 1,
    })
  })

  test('keeps the chosen scope through a submit and reset cycle', async () => {
    const { ctx } = await renderScreen({ focused: true, readEnabled: true })

    await fireEvent.press(screen.getByRole('button', { name: 'Читать' }))
    await act(async () => {
      searchQueryAtom(ctx, 'вера')
    })
    await submitField()
    await act(async () => {
      advanceMorphFrames()
    })

    expect(screen.getByText(READ_PLACEHOLDER)).toBeTruthy()

    await act(async () => {
      searchQueryAtom(ctx, '')
    })
    await act(async () => {
      advanceMorphFrames()
    })

    expect(screen.getByRole('button', { name: 'Читать' })).toBeSelected()
  })

  test('renders the group select in the results style', async () => {
    await renderScreen({ focused: true, query: 'вера', submitted: true })

    expect(getTabsProps('sermons')?.variant).toBe('results')
  })

  test('keeps the scope select in the default style', async () => {
    await renderScreen({ focused: true })

    expect(getTabsProps('listen')?.variant).toBeUndefined()
  })

  test('adds extra space below the results select', async () => {
    await renderScreen({ focused: true, query: 'вера', submitted: true })

    expect(getGroupTabs()).toHaveStyle({ marginBottom: INDENTS.medium })
  })

  test('explains that the read scope is unavailable when its flag is off', async () => {
    await renderScreen({ focused: true })

    await fireEvent.press(screen.getByRole('button', { name: 'Читать' }))

    expect(mockShowInfo).toHaveBeenCalled()
  })

  test('keeps scope pills and recents mounted when the field blurs', async () => {
    await renderScreen({ focused: true, history: [SERMON] })

    await blurField()

    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeSelected()
    expect(screen.getByRole('button', { name: 'Читать' })).toBeTruthy()
    expect(screen.getByText(RECENT_SEARCHES_TITLE)).toBeTruthy()
    expect(screen.getByText(SERMON.title)).toBeTruthy()
  })

  test('keeps the main page content while the clear-history dialog is open', async () => {
    await renderScreen({ focused: true, history: [SERMON] })

    await fireEvent.press(screen.getByText(CLEAR_LABEL))
    await blurField()

    expect(screen.getByText(CLEAR_DIALOG_TITLE)).toBeTruthy()
    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeSelected()
    expect(screen.getByText(RECENT_SEARCHES_TITLE)).toBeTruthy()
    expect(screen.getByText(SERMON.title)).toBeTruthy()
  })

  test('keeps the main page on cancel', async () => {
    await renderScreen({ focused: true, history: [SERMON] })

    await fireEvent.press(screen.getByText(CLEAR_LABEL))
    await blurField()

    await fireEvent.press(screen.getByText(CANCEL_LABEL))

    expect(screen.queryByText(CLEAR_DIALOG_TITLE)).toBeNull()

    await focusField()

    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeTruthy()
    expect(screen.getByText(RECENT_SEARCHES_TITLE)).toBeTruthy()
  })

  test('clears the history on confirm', async () => {
    const { ctx } = await renderScreen({ focused: true, history: [SERMON] })

    await fireEvent.press(screen.getByText(CLEAR_LABEL))
    await blurField()

    await fireEvent.press(screen.getAllByText(CLEAR_LABEL).at(-1) as never)

    await waitFor(() => expect(ctx.get(searchHistoryAtom)).toEqual([]))
    expect(screen.queryByText(CLEAR_DIALOG_TITLE)).toBeNull()

    await focusField()

    expect(screen.getByRole('button', { name: 'Слушать' })).toBeTruthy()
    expect(screen.queryByText(RECENT_SEARCHES_TITLE)).toBeNull()
  })

  test('keeps the main page for a two-character query', async () => {
    await renderScreen({ focused: true, history: [SERMON], query: 'ве' })

    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Читать' })).toBeTruthy()
    expect(screen.getByText(RECENT_SEARCHES_TITLE)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Проповеди' })).toBeNull()
  })

  test('keeps the main page for a two-character query while blurred', async () => {
    await renderScreen({ history: [SERMON], query: 'ве' })

    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Слушать' })).toBeSelected()
    expect(screen.getByText(RECENT_SEARCHES_TITLE)).toBeTruthy()
    expect(screen.getByText(SERMON.title)).toBeTruthy()
  })

  test('dismisses the keyboard while the results list scrolls', async () => {
    await renderScreen({
      focused: true,
      paged: createPaged({ sermons: createGroup([SERMON]) }),
      query: 'вера',
      submitted: true,
    })

    const scrollables = getScrollables()

    expect(scrollables.length).toBeGreaterThan(0)
    scrollables.forEach(scrollable => expect(scrollable.props.keyboardDismissMode).toBe('on-drag'))
  })

  test('keeps recent rows on the compact 12dp gutter', async () => {
    await renderScreen({ history: [SERMON] })

    expect(mockTrackRowGutter).toBe(12)
  })

  test('dismisses the keyboard while the recent searches list scrolls', async () => {
    await renderScreen({ focused: true, history: [SERMON] })

    const scrollables = getScrollables()

    expect(scrollables.length).toBeGreaterThan(0)
    scrollables.forEach(scrollable => expect(scrollable.props.keyboardDismissMode).toBe('on-drag'))
  })

  test('shows the empty state from three characters', async () => {
    await renderScreen({ focused: true, query: 'вер' })

    expect(screen.getByText('Ничего не найдено')).toBeTruthy()
  })

  test('shows the read placeholder in the main page when the read scope is selected', async () => {
    await renderScreen({ focused: true, history: [SERMON], readEnabled: true })

    await fireEvent.press(screen.getByRole('button', { name: 'Читать' }))

    expect(screen.getByRole('header', { name: 'Поиск' })).toBeTruthy()
    expect(screen.getByText(READ_PLACEHOLDER)).toBeTruthy()
    expect(screen.queryByText(RECENT_SEARCHES_TITLE)).toBeNull()
  })

  test('shows the read placeholder and stops fetching when the flag is on', async () => {
    const { ctx } = await renderScreen({ focused: true, readEnabled: true })

    await fireEvent.press(screen.getByRole('button', { name: 'Читать' }))
    await act(async () => {
      searchQueryAtom(ctx, 'вера')
    })

    expect(screen.getByText(READ_PLACEHOLDER)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Проповеди' })).toBeNull()
    expect(mockUsePagedSearch).toHaveBeenLastCalledWith('')
  })

  describe('unified roving list', () => {
    const pressKey = async (
      container: { props: { onKeyDown?: (event: unknown) => void } },
      key: string,
    ) => {
      await act(async () => {
        container.props.onKeyDown?.(createKeyDownEvent(key))
      })
    }

    const renderTypingScreen = async (query = 'отк') =>
      renderScreen({
        distinctValues: withPreachers(ARTIST_HINTS),
        focused: true,
        paged: createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }),
        query,
      })

    const getContainer = () => {
      const container = screen.root?.queryAll(
        entry =>
          typeof entry.props.onKeyDown === 'function' && entry.props.accessibilityRole === 'list',
      )[0]
      if (container === undefined) throw new Error('Unified list container not found')

      return container
    }

    test('roves suggestions with arrows and Tab does not step between them', async () => {
      const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      try {
        await renderTypingScreen('от')
        const first = screen.getByRole('button', { name: ARTIST_ROW })
        const second = screen.getByRole('button', { name: SECOND_ARTIST_ROW })

        expect(second.props.tabIndex).toBe(-1)

        await act(async () => {
          fireEvent(first, 'focus')
        })
        expect(first.props.tabIndex).toBe(0)
        expect(second.props.tabIndex).toBe(-1)

        await pressKey(getContainer(), 'ArrowDown')
        expect(second.props.tabIndex).toBe(0)
        expect(first.props.tabIndex).toBe(-1)

        await pressKey(getContainer(), 'Tab')
        expect(second.props.tabIndex).toBe(-1)
        expect(first.props.tabIndex).toBe(0)
      } finally {
        restorePlatform.restore()
      }
    })

    test('flows arrows from suggestions into results and back in one list', async () => {
      const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      try {
        await renderTypingScreen()
        const secondSuggestion = screen.getByRole('button', { name: SECOND_ARTIST_ROW })

        await act(async () => {
          fireEvent(secondSuggestion, 'focus')
        })
        expect(secondSuggestion.props.tabIndex).toBe(0)

        await pressKey(getContainer(), 'ArrowDown')
        expect(mockSermonRowFocus.get(SERMON.title)?.tabIndex).toBe(0)

        await pressKey(getContainer(), 'ArrowUp')
        expect(secondSuggestion.props.tabIndex).toBe(0)
        expect(mockSermonRowFocus.get(SERMON.title)?.tabIndex).toBe(-1)
      } finally {
        restorePlatform.restore()
      }
    })

    test('continues the same roving after submit hides the suggestions', async () => {
      const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      try {
        await renderTypingScreen()
        const firstSuggestion = screen.getByRole('button', { name: ARTIST_ROW })

        await act(async () => {
          fireEvent(firstSuggestion, 'focus')
        })
        expect(firstSuggestion.props.tabIndex).toBe(0)

        await submitField()
        expect(screen.queryByRole('button', { name: ARTIST_ROW })).toBeNull()

        await pressKey(getContainer(), 'ArrowDown')
        expect(mockSermonRowFocus.get(SERMON.title)?.memberStops?.[0]?.tabIndex).toBe(0)
      } finally {
        restorePlatform.restore()
      }
    })

    test('hides the hint chip while typing and shows it once focus is inside the list', async () => {
      const dom = installFakeDom()
      const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      try {
        const { ctx } = await renderTypingScreen()
        await act(async () => {
          isKeyboardFocusAtom(ctx, true)
        })

        expect(screen.getByRole('button', { name: ARTIST_ROW })).toBeTruthy()
        expect(screen.queryByText(BOTH_HINT)).toBeNull()

        await focusSearchList(dom, true)
        expect(screen.getByText(BOTH_HINT)).toBeTruthy()

        await submitField()

        expect(screen.queryByRole('button', { name: ARTIST_ROW })).toBeNull()
        expect(screen.getByText(RESULTS_HINT)).toBeTruthy()

        await focusSearchList(dom, false)
        expect(screen.queryByText(RESULTS_HINT)).toBeNull()
      } finally {
        dom.restore()
        restorePlatform.restore()
      }
    })
  })

  describe('wide layout', () => {
    beforeEach(() => {
      mockDimensions = WIDE_DIMENSIONS
    })

    test('renders no page title at home', async () => {
      await renderScreen({ history: [SERMON] })

      expect(screen.queryByTestId(TITLE_BLOCK_ID)).toBeNull()
      expect(screen.queryByRole('header', { name: 'Поиск' })).toBeNull()
    })

    test('renders no page title in the submitted pose', async () => {
      await renderScreen({
        focused: true,
        paged: createPaged({ sermons: createGroup([SERMON]) }),
        query: 'вера',
        submitted: true,
      })

      expect(screen.queryByTestId(TITLE_BLOCK_ID)).toBeNull()
      expect(screen.queryByRole('header', { name: 'Поиск' })).toBeNull()
    })

    test('renders the scope pills inline in the field row, after the field', async () => {
      await renderScreen({ history: [SERMON] })

      const row = screen.getByTestId(FIELD_ROW_ID)

      expect(within(row).getByPlaceholderText(SEARCH_PLACEHOLDER)).toBeTruthy()
      expect(within(row).getByRole('button', { name: 'Слушать' })).toBeSelected()
      expect(within(row).getByRole('button', { name: 'Читать' })).toBeTruthy()
      // The scope pills render after the field in the same row.
      expect(getFieldIndex()).toBeLessThan(
        findNodeIndex(node => node.props.testID === 'pill-tabs-stretch-row'),
      )
    })

    test('drops the below-field scope row', async () => {
      await renderScreen({ history: [SERMON] })

      expect(screen.queryByTestId(SCOPE_BLOCK_ID, { includeHiddenElements: true })).toBeNull()
    })

    test('still reveals the group tabs and results on submit', async () => {
      await renderScreen({
        focused: true,
        paged: createPaged({ sermons: createGroup([SERMON]) }),
        query: 'вера',
      })

      await submitField()
      await act(async () => {
        advanceMorphFrames()
      })

      expect(getGroupTabs()).toHaveStyle({ height: CATEGORY_ROW_HEIGHT, opacity: 1 })
      expect(screen.getByRole('button', { name: 'Проповеди' })).toBeSelected()
      expect(screen.getByText(SERMON.title)).toBeTruthy()
      expect(screen.queryByTestId(SCOPE_BLOCK_ID, { includeHiddenElements: true })).toBeNull()
      // The wide category row aligns its first pill with the field magnifier.
      expect(getTabsProps('sermons')?.horizontalInset).toBe(INDENTS.high + INDENTS.middle)
    })

    test('aligns recent rows to the field magnifier edge', async () => {
      await renderScreen({ history: [SERMON] })

      expect(mockTrackRowGutter).toBe(INDENTS.high)
    })

    test('aligns result rows to the field magnifier edge', async () => {
      await renderScreen({
        focused: true,
        paged: createPaged({ sermons: createGroup([SERMON]) }),
        query: 'вера',
        submitted: true,
      })

      expect(mockTrackRowGutter).toBe(INDENTS.high)
    })

    test('aligns playlist and preacher rows to the field magnifier edge', async () => {
      await renderScreen({
        focused: true,
        paged: createPaged({
          playlists: createGroup([PLAYLIST]),
          preachers: createGroup([PREACHER]),
        }),
        query: 'вера',
        submitted: true,
      })

      await fireEvent.press(screen.getByRole('button', { name: 'Плейлисты' }))

      const playlistRow = screen.getByText(PLAYLIST.title).parent?.parent

      expect(playlistRow).toHaveStyle({ paddingHorizontal: INDENTS.high + INDENTS.middle })
      expect(StyleSheet.flatten(playlistRow?.props.style).marginHorizontal).toBeUndefined()

      await fireEvent.press(screen.getByRole('button', { name: 'Проповедники' }))

      expect(mockTrackRowGutter).toBe(INDENTS.high)
    })
  })
})
