import { act, fireEvent, screen } from '@testing-library/react-native'
import { useEffect } from 'react'
import { BackHandler, Platform, View } from 'react-native'
import { searchQueryAtom } from 'features/sermon-search'
import { type SermonData } from 'entities/sermon'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { ctx } from 'shared/lib/reatom-ctx'
import { requestNativeFocus } from 'shared/lib/tv'
import { renderWithProviders } from 'shared/mocks'
import { type PagedSearch } from '../lib/pagedGroup'
import { usePagedSearch } from '../lib/usePagedSearch'
import { submittedSearchQueryAtom } from '../model/searchSession'
import { SearchScreen } from './SearchScreen'

const mockUsePagedSearch = usePagedSearch as jest.MockedFunction<typeof usePagedSearch>

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: 800, width: 1024 }),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  usePathname: () => '/search',
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true, navigate: jest.fn() }),
}))

jest.mock('../lib/usePagedSearch', () => ({ usePagedSearch: jest.fn() }))
jest.mock('entities/feature-flags', () => ({ useFeatureFlag: jest.fn(() => false) }))
jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))
jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children }: { children: React.ReactElement }) => children,
}))
jest.mock('entities/player', () => ({ usePlayNewSermon: jest.fn() }))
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
jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: jest.fn(() => []),
  useHistoryProgressMap: jest.fn(() => new Map()),
  useHistorySermonIds: jest.fn(() => new Set()),
}))
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))
jest.mock('expo-intent-launcher', () => ({
  ResultCode: { Success: 0 },
  startActivityAsync: jest.fn(),
}))
jest.mock('shared/lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

const FIELD_TAG = 202
const TABS_TAG = 301
const SCOPE_TAG = 302
const CONTAINER_TAG = 400
const FAVORITE_TAG = 303
const PILL_TAG = 900
const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'
const FAVORITE_LABEL = 'Добавить в избранное'

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => {
    if (typeof node === 'number') return node
    const candidate = node as { id?: number; props?: Record<string, unknown> } | null
    const props = candidate?.props
    if (candidate?.id !== undefined) return candidate.id
    if (props === undefined) return null
    if (props.placeholder === SEARCH_PLACEHOLDER) return FIELD_TAG
    if (props.accessibilityLabel === 'Проповеди') return TABS_TAG
    if (props.accessibilityLabel === 'Слушать') return SCOPE_TAG
    if (props.accessibilityLabel === FAVORITE_LABEL) return FAVORITE_TAG
    if (
      typeof props.onPressIn === 'function' &&
      props.focusable !== undefined &&
      props.accessibilityRole === undefined
    )
      return CONTAINER_TAG

    return null
  },
}))

const SERMON: SermonData = {
  artist: 'Иван',
  artwork: null,
  audioUrl: 'https://example.com/sermon.mp3',
  id: 'sermon-1',
  title: 'Проповедь о вере',
}

const createGroup = <T,>(items: T[]) => ({
  hasMore: false,
  isLoading: false,
  isLoadingMore: false,
  items,
  loadMore: jest.fn(),
})

const paged: PagedSearch = {
  playlists: createGroup([]),
  preachers: createGroup([]),
  sermons: createGroup([SERMON]),
}

const PillProbe = () => {
  const register = useFocusTargetRegistration('miniPill')

  useEffect(() => {
    register({ id: PILL_TAG } as never)
  }, [register])

  return <View testID='pill-probe' />
}

const findByLabel = (label: string) => screen.getByLabelText(label)

const renderSearch = async () => {
  searchQueryAtom(ctx, 'вера')
  submittedSearchQueryAtom(ctx, 'вера')
  mockUsePagedSearch.mockReturnValue(paged)

  return renderWithProviders(
    <>
      <PillProbe />
      <SearchScreen
        onSermonPress={jest.fn()}
        onPlaylistPress={jest.fn()}
        onPreacherPress={jest.fn()}
      />
    </>,
    { ctx },
  )
}

describe('<SearchScreen> TV focus chain', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>
  let restoreIsTv: jest.SpyInstance
  let backCalls: Array<() => boolean>
  let backSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    restoreIsTv = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    backCalls = []
    backSpy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((
      _event: string,
      handler: () => boolean,
    ) => {
      backCalls.unshift(handler)

      return { remove: jest.fn() }
    }) as never)
  })

  afterEach(() => {
    backSpy.mockRestore()
    restoreIsTv.mockRestore()
    restorePlatform.restore()
  })

  test('routes the clear button, scope pill, category tabs and results container down the chain', async () => {
    await renderSearch()

    const clear = findByLabel('Очистить')
    const scope = findByLabel('Слушать')
    const category = findByLabel('Проповеди')
    const gate = screen.root?.queryAll(
      node => node.props.focusable === true && node.props.nextFocusDown === PILL_TAG,
    )[0]

    expect(clear.props.nextFocusDown).toBe(TABS_TAG)
    expect(scope.props.nextFocusDown).toBe(TABS_TAG)
    expect(category.props.nextFocusUp).toBe(FIELD_TAG)
    expect(category.props.nextFocusDown).toBe(CONTAINER_TAG)
    expect(gate?.props.nextFocusUp).toBe(TABS_TAG)
    expect(gate?.props.nextFocusDown).toBe(PILL_TAG)
  })

  test('keeps the favorites heart unreachable while the results list is closed', async () => {
    await renderSearch()

    expect(findByLabel(FAVORITE_LABEL).props.focusable).toBe(false)
  })

  test('enters on OK, exits on Back to the container and keeps its pill route', async () => {
    await renderSearch()

    const gate = screen.root?.queryAll(
      node => node.props.focusable === true && node.props.nextFocusDown === PILL_TAG,
    )[0]
    expect(gate).toBeTruthy()
    expect(findByLabel(FAVORITE_LABEL).props.focusable).toBe(false)

    await fireEvent(gate as never, 'pressIn')
    await fireEvent(gate as never, 'pressOut')

    // Entered: the gate is inert while rows rove; the heart joins the rove.
    const enteredGate = screen.root?.queryAll(
      node => node.props.focusable === false && node.props.nextFocusDown === PILL_TAG,
    )[0]
    expect(enteredGate).toBeTruthy()
    expect(findByLabel(FAVORITE_LABEL).props.focusable).toBe(true)

    let handled = false
    await act(async () => {
      handled = backCalls[0]?.() ?? false
    })
    expect(handled).toBe(true)

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 30))
    })

    // Exited: the container holds focus again and still routes Down to the pill.
    const restoredGate = screen.root?.queryAll(
      node => node.props.focusable === true && node.props.nextFocusDown === PILL_TAG,
    )[0]
    expect(restoredGate).toBeTruthy()
    expect(restoredGate?.props.nextFocusUp).toBe(TABS_TAG)
    expect(findByLabel(FAVORITE_LABEL).props.focusable).toBe(false)
    expect(jest.mocked(requestNativeFocus)).toHaveBeenCalled()
  })
})
