import { createCtx } from '@reatom/framework'
import { Platform, StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { useTourActionRegistrar } from 'features/onboarding'
import { isSearchOpenAtom, searchQueryAtom, useSermonPlayback } from 'features/sermon-search'
import { isSearchFieldFocusedAtom } from 'features/sermon-search/@x/barMorph'
import { renderWithProviders } from 'shared/mocks'
import {
  BAR_OUTER_GAP,
  BAR_TOP_ISLAND_MARGIN,
  getEffectiveKeyboardLift,
  resetInsetsCacheForTests,
  setKeyboardLiftSuppressed,
  WIDE_BAR_ROW_HEIGHT,
} from 'shared/ui/layout'
import { useSearchTourActions } from '../lib/useSearchTourActions'
import { searchSessionNonceAtom } from '../model/searchSession'
import { SearchTabScreen } from './SearchTabScreen'

// The wide layout resolves a non-zero computed top edge, so the manual padding
// and the native lateral edges can be asserted apart from each other.
const WIDE_DIMENSIONS = { fontScale: 1, height: 800, width: 1024 }
const COMPACT_DIMENSIONS = { fontScale: 1, height: 844, width: 390 }
const WIDE_TOP_CHROME_HEIGHT = BAR_TOP_ISLAND_MARGIN + WIDE_BAR_ROW_HEIGHT + BAR_OUTER_GAP
const SEARCH_ROUTE = '/search'

let mockDimensions = WIDE_DIMENSIONS

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockDimensions,
}))

let mockLeftInset = 0

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({ bottom: 0, left: mockLeftInset, right: 0, top: 0 }),
  }
})

let mockPathname = '/listen'

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  usePathname: () => mockPathname,
  useRouter: () => ({ setParams: jest.fn() }),
}))

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    ...actual,
    BlurBackdrop: ({ children, routeKey }: { children: React.ReactNode; routeKey: string }) => (
      <>
        <MockText>{`BLUR_TARGET:${routeKey}`}</MockText>
        {children}
      </>
    ),
  }
})

jest.mock('shared/ui/inset-sync', () => {
  const actual = jest.requireActual('shared/ui/inset-sync')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <MockText>{`INSET_EDGES:${(edges ?? []).join('|')}`}</MockText>
        {children}
      </>
    ),
  }
})

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('features/add-to-playlist', () => ({
  useAddToPlaylistModal: jest.fn(() => ({ modal: null, openAddToPlaylist: jest.fn() })),
}))

jest.mock('features/sermon-search', () => {
  const actual = jest.requireActual('features/sermon-search')

  return {
    ...actual,
    useSermonPlayback: jest.fn(),
  }
})

jest.mock('features/onboarding', () => ({
  useTourActionRegistrar: jest.fn(),
}))

jest.mock('../lib/useSearchTourActions', () => ({
  useSearchTourActions: jest.fn(),
}))

jest.mock('./SearchScreen', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { SearchScreen: () => <MockText>SEARCH_SCREEN</MockText> }
})

const mockedUseSermonPlayback = jest.mocked(useSermonPlayback)
const mockedUseTourActionRegistrar = jest.mocked(useTourActionRegistrar)
const mockedUseSearchTourActions = jest.mocked(useSearchTourActions)

const CLOSE_PICKER_ACTION_ID = 'close-sermon-playlist-picker'

// Total layout padding from the page content up to the screen root: the root is
// the only padded ancestor of the mocked search page.
const ancestorPadding = (
  node: TestInstance,
  edge: 'paddingLeft' | 'paddingRight' | 'paddingTop',
): number => {
  let padding = 0
  let current: null | TestInstance = node

  while (current !== null) {
    padding += StyleSheet.flatten(current.props.style)?.[edge] ?? 0
    current = current.parent
  }

  return padding
}

const renderScreen = async (ctx = createCtx()) => {
  const result = await renderWithProviders(<SearchTabScreen />, { ctx })

  return { ...result, ctx }
}

describe('<SearchTabScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname = '/listen'
    mockDimensions = WIDE_DIMENSIONS
    mockLeftInset = 0
    setKeyboardLiftSuppressed(false)
    resetInsetsCacheForTests()
    mockedUseSermonPlayback.mockReturnValue({
      closePicker: jest.fn(),
      modal: null,
      onSermonPress: jest.fn(),
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders the search page under its own blur target', async () => {
    const { getByText } = await renderScreen()

    expect(getByText('BLUR_TARGET:/search')).toBeTruthy()
    expect(getByText('SEARCH_SCREEN')).toBeTruthy()
  })

  test('keeps its computed top and leaves the lateral padding to the wrapper', async () => {
    mockLeftInset = 8

    const { getByText } = await renderScreen()
    const page = getByText('SEARCH_SCREEN')

    // The field pill needs the higher of the safe area and the wide island
    // band, so the top stays a resolved layout padding. The lateral edges are
    // the wrapper's job (it pads them for both the first frames and rest).
    expect(ancestorPadding(page, 'paddingTop')).toBe(WIDE_TOP_CHROME_HEIGHT)
    expect(ancestorPadding(page, 'paddingLeft')).toBe(0)
    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
  })

  test('keeps the bottom search island in its closed circle pose on the route', async () => {
    const ctx = createCtx()
    isSearchOpenAtom(ctx, false)

    mockPathname = SEARCH_ROUTE
    const { rerender } = await renderScreen(ctx)

    // The field lives on the page now: the bottom island must not morph into a
    // field pill, so nothing writes the morph's open flag on the search route.
    expect(ctx.get(isSearchOpenAtom)).toBe(false)

    mockPathname = '/more'
    await rerender(<SearchTabScreen />)

    expect(ctx.get(isSearchOpenAtom)).toBe(false)
  })

  test('does not focus the page field when the search route opens', async () => {
    const ctx = createCtx()
    isSearchFieldFocusedAtom(ctx, false)

    mockPathname = '/listen'
    const { rerender } = await renderScreen(ctx)

    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)

    mockPathname = SEARCH_ROUTE
    await rerender(<SearchTabScreen />)

    // Entering the tab leaves the field untouched: no autofocus, no keyboard.
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })

  test('resets the session when the path moves away from search', async () => {
    const ctx = createCtx()
    isSearchOpenAtom(ctx, false)
    searchQueryAtom(ctx, 'вера')
    isSearchFieldFocusedAtom(ctx, true)
    searchSessionNonceAtom(ctx, 3)

    mockPathname = SEARCH_ROUTE
    const { rerender } = await renderScreen(ctx)

    mockPathname = '/listen'
    await rerender(<SearchTabScreen />)

    expect(ctx.get(searchQueryAtom)).toBe('')
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
    // The bump remounts SearchScreen, so scope/group/page state resets too.
    expect(ctx.get(searchSessionNonceAtom)).toBe(4)
  })

  test('keeps the session alive under a nested search detail route', async () => {
    const ctx = createCtx()
    searchQueryAtom(ctx, 'вера')
    searchSessionNonceAtom(ctx, 1)
    isSearchFieldFocusedAtom(ctx, false)

    mockPathname = SEARCH_ROUTE
    const { rerender } = await renderScreen(ctx)

    mockPathname = '/search/playlist'
    await rerender(<SearchTabScreen />)

    expect(ctx.get(searchQueryAtom)).toBe('вера')
    expect(ctx.get(searchSessionNonceAtom)).toBe(1)
    // A detail push stays inside the search route: nothing focuses the field.
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })

  test('registers the tour actions on behalf of the page', async () => {
    await renderScreen()

    expect(mockedUseSearchTourActions).toHaveBeenCalledTimes(1)
    expect(mockedUseTourActionRegistrar).toHaveBeenCalledWith(
      CLOSE_PICKER_ACTION_ID,
      expect.anything(),
    )
  })

  test('keeps the bottom chrome under the keyboard on the compact search route', async () => {
    mockDimensions = COMPACT_DIMENSIONS
    mockPathname = SEARCH_ROUTE

    await renderScreen()

    expect(getEffectiveKeyboardLift(240)).toBe(0)
  })

  test('lifts the bottom chrome again when the route leaves search', async () => {
    mockDimensions = COMPACT_DIMENSIONS
    mockPathname = SEARCH_ROUTE
    const { rerender } = await renderScreen()

    expect(getEffectiveKeyboardLift(240)).toBe(0)

    mockPathname = '/listen'
    await rerender(<SearchTabScreen />)

    expect(getEffectiveKeyboardLift(240)).toBe(-240)
  })

  test('restores the keyboard lift when the page unmounts while suppressed', async () => {
    mockDimensions = COMPACT_DIMENSIONS
    mockPathname = SEARCH_ROUTE
    const { unmount } = await renderScreen()

    expect(getEffectiveKeyboardLift(240)).toBe(0)

    await unmount()

    // The suppression is scoped to the mounted search page: leaving it must
    // hand the shared lift back to the rest of the app.
    expect(getEffectiveKeyboardLift(240)).toBe(-240)
  })

  test('keeps the keyboard lift on a nested search detail route', async () => {
    mockDimensions = COMPACT_DIMENSIONS
    mockPathname = '/search/playlist'

    await renderScreen()

    // Only the compact root owns the typing surface; a detail screen keeps the
    // normal bottom-chrome lift.
    expect(getEffectiveKeyboardLift(240)).toBe(-240)
  })

  test('suppresses the lift on the wide search route too', async () => {
    mockPathname = SEARCH_ROUTE

    // The default window is tablet-class (wide): the route hosts a typing
    // surface here as well, so the bottom chrome stays under the keyboard.
    await renderScreen()

    expect(getEffectiveKeyboardLift(240)).toBe(0)
  })

  test('keeps the web lift while the compact search field is not focused', async () => {
    mockDimensions = COMPACT_DIMENSIONS
    mockPathname = SEARCH_ROUTE
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderScreen()

    // With the keyboard down the web lift keeps compensating the Safari
    // toolbar band, exactly as before the parity change.
    expect(getEffectiveKeyboardLift(240)).toBe(-240)
  })

  test('suppresses the web lift while the compact search field is focused', async () => {
    mockDimensions = COMPACT_DIMENSIONS
    mockPathname = SEARCH_ROUTE
    jest.replaceProperty(Platform, 'OS', 'web')
    const ctx = createCtx()
    isSearchFieldFocusedAtom(ctx, true)

    await renderScreen(ctx)

    // The keyboard is up: `interactive-widget=overlays-content` keeps both
    // viewports unsized, so the chrome stays under the keyboard, like native.
    expect(getEffectiveKeyboardLift(240)).toBe(0)
  })

  test('suppresses the web lift while the wide search field is focused', async () => {
    mockPathname = SEARCH_ROUTE
    jest.replaceProperty(Platform, 'OS', 'web')
    const ctx = createCtx()
    isSearchFieldFocusedAtom(ctx, true)

    await renderScreen(ctx)

    // The wide layout is no exception on web: while the field is focused the
    // chrome stays parked under the keyboard.
    expect(getEffectiveKeyboardLift(240)).toBe(0)
  })
})
