import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { BackHandler, Platform, StyleSheet, Text, type ViewInstance } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { authStatusAtom, authUserAtom, restoreSession } from 'entities/auth'
import { authMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { useFocusTarget } from 'shared/lib/list-navigation'
import { ctx as appCtx } from 'shared/lib/reatom-ctx'
import { createKeyDownEvent } from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import {
  BAR_OUTER_GAP,
  BAR_TOP_ISLAND_MARGIN,
  resetInsetsCacheForTests,
  WIDE_BAR_ROW_HEIGHT,
  WIDE_CONTENT_TOP_GAP,
} from 'shared/ui/layout'
import { MoreScreen } from './MoreScreen'

// The floating top island occupies this much of the scroll content in wide,
// plus the extra clearance that keeps the first section header clear of it.
const WIDE_TOP_CHROME_SCROLL_INSET =
  BAR_TOP_ISLAND_MARGIN + WIDE_BAR_ROW_HEIGHT + BAR_OUTER_GAP + WIDE_CONTENT_TOP_GAP

const WIDE_DIMENSIONS = { fontScale: 1, height: 800, width: 1024 }
const COMPACT_DIMENSIONS = { fontScale: 1, height: 390, width: 844 }

const mockUseWindowDimensions = jest.fn(() => WIDE_DIMENSIONS)

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockUseWindowDimensions(),
}))

let mockTopInset = 0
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

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const SCROLL_HOST_TYPES = new Set(['RCTScrollView', 'ScrollView'])
const TITLE_ROW_TEST_ID = 'screen-title-row'

const MINI_PILL_TAG = 900
const HEADER_ESCAPE_TAG = 310
const MENU_CONTAINER_TAG = 400
const PAGE_LIST_PROBE_ID = 'page-list-target'

const MENU_ROW_TAGS = new Map([
  ['История прослушивания', 502],
  ['Настройки', 503],
  ['О приложении', 504],
  ['Офлайн', 501],
  ['Поделиться приложением', 505],
])

const collectNodeText = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (value == null || typeof value !== 'object') return ''
  if (Array.isArray(value)) return value.map(collectNodeText).join('')

  const element = value as { props?: Record<string, unknown> }
  if (element.props == null) return ''

  return collectNodeText(element.props.children)
}

// Native tags for the More screen tree: registered probes carry their `id`,
// the header help button owns the escape slot, menu rows are resolved by their
// label and the gated list wrapper is the only role-less View exposing the
// container focus contract.
const findAndroidTag = (node: unknown): null | number => {
  const candidate = node as
    { id?: number; props?: null | Record<string, unknown> } | null | undefined
  if (candidate?.id !== undefined) return candidate.id

  const props = candidate?.props
  if (props == null) return null
  if (props.accessibilityLabel === 'Онбординг и помощь') return HEADER_ESCAPE_TAG

  if (props.accessibilityRole === 'button') {
    const rowTag = MENU_ROW_TAGS.get(collectNodeText(props.children).trim())
    if (rowTag !== undefined) return rowTag
  }

  if (
    props.accessibilityRole === undefined &&
    typeof props.focusable === 'boolean' &&
    typeof props.hasTVPreferredFocus === 'boolean'
  )
    return MENU_CONTAINER_TAG

  return null
}

const PageListTargetProbe = () => {
  const pageListTarget = useFocusTarget('pageList')

  return (
    <Text testID={PAGE_LIST_PROBE_ID}>
      {pageListTarget === undefined ? 'none' : String(pageListTarget)}
    </Text>
  )
}

const findContentScrollView = () =>
  screen.root?.queryAll(
    instance =>
      SCROLL_HOST_TYPES.has(String(instance.type)) &&
      instance.props.contentContainerStyle !== undefined,
  )[0]

// Text of the first content block inside the scroll container. In wide the
// empty title row is gone, so the app name must own the top of the content.
const firstScrollContentText = (): null | string => {
  const [firstText] = findContentScrollView()?.queryAll(node => node.type === 'Text') ?? []
  return firstText ? String(firstText.props.children) : null
}

// Total layout padding between the scroll host and the screen root. Any value
// here is an opaque band that clips the list and swallows drags over it.
const ancestorPadding = (start: TestInstance, edge: 'paddingLeft' | 'paddingTop'): number => {
  let padding = 0
  let current: null | TestInstance = start

  while (current !== null) {
    padding += StyleSheet.flatten(current.props.style)?.[edge] ?? 0
    current = current.parent
  }

  return padding
}

const topBandHeightAboveScroller = (scrollView: TestInstance): number =>
  ancestorPadding(scrollView, 'paddingTop')

const ADMIN_PANEL_LABEL = 'В админ панель'

const mockPush = jest.fn()

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    ...actual,
    BlurBackdrop: ({ children, routeKey }: { children: ReactNode; routeKey: string }) => (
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
    InsetSyncView: ({ children, edges }: { children: ReactNode; edges?: string[] }) => (
      <>
        <MockText>{`INSET_EDGES:${(edges ?? []).join('|')}`}</MockText>
        {children}
      </>
    ),
  }
})

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: () => () => {} }),
  usePathname: () => '/more',
  useRouter: () => ({
    push: mockPush,
  }),
}))

jest.mock('entities/auth', () => ({
  ...jest.requireActual('entities/auth'),
  restoreSession: jest.fn(),
}))

const mockedRestoreSession = jest.mocked(restoreSession)

jest.mock('shared/ui/theme', () => ({
  COLORS: { disabled: '#ccc', white: '#fff' },
  FONT_SIZES: { base: 16, lg: 20, sm: 12 },
  INDENTS: { high: 16, low: 8, medium: 12 },
  MIN_TOUCH_TARGET: 48,
  RADIUSES: { middle: 12 },
  resolveColor: (color: unknown, fallback: string) => color ?? fallback,
  useTheme: () => ({
    currentTheme: {
      background: '#ffffff',
      primary: '#f16031',
      surface: '#f5f5f5',
      text: '#000000',
      textMuted: '#999999',
    },
  }),
  withAlpha: (color: string, alpha: number) => `${color}|${alpha}`,
}))

jest.mock('shared/config', () => ({
  APP_NAME: 'TestApp',
  APP_VERSION: '1.0.0',
}))

const setAuthenticatedUser = (ctx: ReturnType<typeof createCtx>, role: 'admin' | 'moderator') => {
  authUserAtom(ctx, authMocks.getAuthControllerGetProfileResponseMock({ role }))
  authStatusAtom(ctx, 'authenticated')
}

describe('<MoreScreen>', () => {
  beforeEach(() => {
    mockPush.mockClear()
    mockedRestoreSession.mockClear()
    mockedRestoreSession.mockResolvedValue(null)
    mockUseWindowDimensions.mockReturnValue(WIDE_DIMENSIONS)
    mockTopInset = 0
    mockLeftInset = 0
    resetInsetsCacheForTests()
  })

  test('renders app name, version and description in the header', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    expect(getByText('TestApp')).toBeTruthy()
    expect(getByText('v1.0.0')).toBeTruthy()
    expect(getByText('Приложение для прослушивания и чтения проповедей')).toBeTruthy()
  })

  test('drops the title row in the wide layout', async () => {
    const { queryByRole, queryByTestId } = await renderWithProviders(<MoreScreen />)

    expect(queryByRole('header', { name: 'Ещё' })).toBeNull()
    // The row is not rendered at all: no empty spacer above the app name.
    expect(queryByTestId(TITLE_ROW_TEST_ID)).toBeNull()
    expect(firstScrollContentText()).toBe('TestApp')
  })

  test('renders the title row in the compact layout', async () => {
    mockUseWindowDimensions.mockReturnValue(COMPACT_DIMENSIONS)

    const { getByRole, getByTestId } = await renderWithProviders(<MoreScreen />)

    expect(getByRole('header', { name: 'Ещё' })).toBeTruthy()
    expect(getByTestId(TITLE_ROW_TEST_ID)).toBeTruthy()
  })

  test('exposes the page content as the /more blur backdrop', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)

    expect(getByText('BLUR_TARGET:/more')).toBeTruthy()
  })

  test('does not render the admin panel button when unauthenticated', async () => {
    const ctx = createCtx()
    authStatusAtom(ctx, 'unauthenticated')

    const { queryByLabelText } = await renderWithProviders(<MoreScreen />, { ctx })

    expect(queryByLabelText(ADMIN_PANEL_LABEL)).toBeNull()
  })

  test('does not render the admin panel button for a regular user', async () => {
    const ctx = createCtx()
    authUserAtom(ctx, authMocks.getAuthControllerGetProfileResponseMock({ role: 'user' }))
    authStatusAtom(ctx, 'authenticated')

    const { queryByLabelText } = await renderWithProviders(<MoreScreen />, { ctx })

    expect(queryByLabelText(ADMIN_PANEL_LABEL)).toBeNull()
  })

  test('renders the admin panel button for an admin user', async () => {
    const ctx = createCtx()
    setAuthenticatedUser(ctx, 'admin')

    const { getByLabelText } = await renderWithProviders(<MoreScreen />, { ctx })

    expect(getByLabelText(ADMIN_PANEL_LABEL)).toBeTruthy()
  })

  test('renders the admin panel button for a moderator user', async () => {
    const ctx = createCtx()
    setAuthenticatedUser(ctx, 'moderator')

    const { getByLabelText } = await renderWithProviders(<MoreScreen />, { ctx })

    expect(getByLabelText(ADMIN_PANEL_LABEL)).toBeTruthy()
  })

  test('admin panel button navigates to /admin on press', async () => {
    const ctx = createCtx()
    setAuthenticatedUser(ctx, 'admin')

    const { getByLabelText } = await renderWithProviders(<MoreScreen />, { ctx })

    await fireEvent.press(getByLabelText(ADMIN_PANEL_LABEL))
    expect(mockPush).toHaveBeenCalledWith('/admin')
  })

  test('restores the session on mount when auth status is idle', async () => {
    const ctx = createCtx()

    await renderWithProviders(<MoreScreen />, { ctx })

    expect(mockedRestoreSession).toHaveBeenCalledTimes(1)
  })

  test('renders offline menu item', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    expect(getByText('Офлайн')).toBeTruthy()
  })

  test('offline item navigates to /offline on press', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    await fireEvent.press(getByText('Офлайн'))
    expect(mockPush).toHaveBeenCalledWith('/offline')
  })

  test('renders history menu item', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    expect(getByText('История прослушивания')).toBeTruthy()
  })

  test('history item navigates to /history on press', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    await fireEvent.press(getByText('История прослушивания'))
    expect(mockPush).toHaveBeenCalledWith('/history')
  })

  test('renders settings menu item', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    expect(getByText('Настройки')).toBeTruthy()
  })

  test('settings item navigates to /settings on press', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    await fireEvent.press(getByText('Настройки'))
    expect(mockPush).toHaveBeenCalledWith('/settings')
  })

  test('renders about menu item', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    expect(getByText('О приложении')).toBeTruthy()
  })

  test('about item navigates to /about on press', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    await fireEvent.press(getByText('О приложении'))
    expect(mockPush).toHaveBeenCalledWith('/about')
  })

  test('renders share menu item', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    expect(getByText('Поделиться приложением')).toBeTruthy()
  })

  test('share item navigates to /share on press', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)
    await fireEvent.press(getByText('Поделиться приложением'))
    expect(mockPush).toHaveBeenCalledWith('/share')
  })

  test('leaves the safe-area padding to the inset-sync wrapper', async () => {
    mockTopInset = 24
    mockLeftInset = 8

    await renderWithProviders(<MoreScreen />)

    const scrollView = findContentScrollView()
    expect(scrollView && ancestorPadding(scrollView, 'paddingTop')).toBe(0)
    expect(scrollView && ancestorPadding(scrollView, 'paddingLeft')).toBe(0)
  })

  test('applies the top and lateral insets natively at the root', async () => {
    const { getByText } = await renderWithProviders(<MoreScreen />)

    expect(getByText('INSET_EDGES:top|left|right')).toBeTruthy()
  })

  test('reserves the wide top island inside the scroll content, not as a band above it', async () => {
    await renderWithProviders(<MoreScreen />)
    const scrollView = findContentScrollView()

    expect(scrollView).toBeDefined()
    // Jest renders a tablet-class frame, so the wide layout is active and the
    // provider's zero insets leave only the island clearance to reserve.
    expect(StyleSheet.flatten(scrollView?.props.contentContainerStyle)?.paddingTop).toBe(
      WIDE_TOP_CHROME_SCROLL_INSET,
    )
    // No opaque plate above the scroller: it would clip the first rows and
    // swallow drags that start over the band.
    expect(scrollView && topBandHeightAboveScroller(scrollView)).toBe(0)
    expect(scrollView?.props.tabIndex).toBeUndefined()
    expect(StyleSheet.flatten(scrollView?.props.style)?.outlineStyle).toBeUndefined()
  })
})

describe('<MoreScreen> web roving menu', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  const renderMore = async (extra?: ReactNode) => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)

    return renderWithProviders(
      <>
        <MoreScreen />
        {extra}
      </>,
      { ctx },
    )
  }

  const getRow = (label: string) => {
    let node: null | TestInstance = screen.getByText(label)
    while (node !== null && node.props.tabIndex === undefined) node = node.parent

    if (node === null) throw new Error(`focusable row "${label}" was not rendered`)

    return node
  }
  const getContainer = () =>
    screen.root?.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
  const pressKey = async (key: string) => {
    await act(async () => {
      getContainer()?.props.onKeyDown(createKeyDownEvent(key))
    })
  }

  test('keeps the page scroll host out of the web tab order and free of a UA outline', async () => {
    await renderMore()
    const scrollView = findContentScrollView()

    expect(scrollView?.props.tabIndex).toBe(-1)
    expect(StyleSheet.flatten(scrollView?.props.style)).toMatchObject({ outlineStyle: 'none' })
  })

  test('makes every menu item its own tab stop while arrows still rove the highlight', async () => {
    await renderMore()
    const labels = [
      'Офлайн',
      'История прослушивания',
      'Настройки',
      'О приложении',
      'Поделиться приложением',
    ]
    for (const label of labels) expect(getRow(label).props.tabIndex).toBe(0)
    expect(getContainer()?.props.tabIndex).toBeUndefined()

    await act(async () => {
      getRow('Офлайн').props.onFocus()
    })

    expect(StyleSheet.flatten(getRow('Офлайн').props.style).backgroundColor).toBe('#f16031|0.12')
    expect(StyleSheet.flatten(getRow('История прослушивания').props.style).backgroundColor).toBe(
      '#f5f5f5',
    )

    await pressKey('ArrowDown')

    expect(getRow('История прослушивания').props.tabIndex).toBe(0)
    expect(StyleSheet.flatten(getRow('Офлайн').props.style).backgroundColor).toBe('#f5f5f5')
    expect(StyleSheet.flatten(getRow('История прослушивания').props.style).backgroundColor).toBe(
      '#f16031|0.12',
    )
  })

  test('leaves Tab to the page cycle instead of skipping the menu', async () => {
    await renderMore()
    const container = getContainer()
    if (!container) throw new Error('menu container was not rendered')
    await act(async () => {
      getRow('Офлайн').props.onFocus()
    })
    const event = createKeyDownEvent('Tab')
    await act(async () => {
      container.props.onKeyDown(event)
    })

    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(getRow('История прослушивания').props.tabIndex).toBe(0)
  })

  test('arrow boundaries wrap inside the menu', async () => {
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }
    await renderMore(
      <>
        <FocusChainProbe slot='pageAction' node={pageActionNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
    )

    await act(async () => {
      getRow('Офлайн').props.onFocus()
    })
    await pressKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(StyleSheet.flatten(getRow('Поделиться приложением').props.style).backgroundColor).toBe(
      '#f16031|0.12',
    )

    await act(async () => {
      getRow('Офлайн').props.onFocus()
    })
    for (let step = 0; step < 5; step += 1) await pressKey('ArrowDown')

    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(StyleSheet.flatten(getRow('Офлайн').props.style).backgroundColor).toBe('#f16031|0.12')
  })
})

describe('<MoreScreen> Android D-pad menu gate', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>
  let backSpy: jest.SpyInstance

  beforeEach(() => {
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockImplementation(findAndroidTag)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    backSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation(() => ({ remove: jest.fn() }) as never)
  })

  afterEach(() => {
    backSpy.mockRestore()
    restorePlatform.restore()
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockImplementation(() => null)
  })

  const renderMoreWithProbes = async (options?: { ctx?: ReturnType<typeof createCtx> }) =>
    renderWithProviders(
      <>
        <FocusChainProbe slot='miniPill' node={{ id: MINI_PILL_TAG } as unknown as ViewInstance} />
        <MoreScreen />
        <PageListTargetProbe />
      </>,
      options,
    )

  const findMenuGate = () =>
    screen.root?.queryAll(
      node => node.props.focusable === true && node.props.nextFocusDown === MINI_PILL_TAG,
    )[0]

  const getMenuRow = (label: string) => {
    let node: null | TestInstance = screen.getByText(label)
    while (node !== null && node.props.accessibilityRole !== 'button') node = node.parent

    if (node === null) throw new Error(`menu row "${label}" was not rendered`)

    return node
  }

  const enterMenu = async () => {
    const gate = findMenuGate()
    if (!gate) throw new Error('menu gate was not rendered')
    await fireEvent(gate as never, 'pressIn')
    await fireEvent(gate as never, 'pressOut')
  }

  const pressHardwareBack = async () => {
    const registrations = backSpy.mock.calls.filter(
      ([event]: [string]) => event === 'hardwareBackPress',
    )
    const handler = registrations[registrations.length - 1]?.[1] as (() => boolean) | undefined
    if (!handler) throw new Error('hardware Back listener was not registered')

    let handled = false
    await act(async () => {
      handled = handler()
    })

    return handled
  }

  test('keeps the menu rows unfocusable until the container is entered, then opens them', async () => {
    await renderMoreWithProbes()

    expect(getMenuRow('Офлайн').props.focusable).toBe(false)

    await enterMenu()

    for (const label of MENU_ROW_TAGS.keys()) expect(getMenuRow(label).props.focusable).toBe(true)
  })

  test('wires the row D-pad chain with wrap routes at both ends', async () => {
    await renderMoreWithProbes()

    expect(getMenuRow('Офлайн').props.nextFocusDown).toBe(
      MENU_ROW_TAGS.get('История прослушивания'),
    )
    expect(getMenuRow('Офлайн').props.nextFocusUp).toBe(MENU_ROW_TAGS.get('Поделиться приложением'))
    expect(getMenuRow('Настройки').props.nextFocusUp).toBe(
      MENU_ROW_TAGS.get('История прослушивания'),
    )
    expect(getMenuRow('Настройки').props.nextFocusDown).toBe(MENU_ROW_TAGS.get('О приложении'))
    expect(getMenuRow('Поделиться приложением').props.nextFocusDown).toBe(
      MENU_ROW_TAGS.get('Офлайн'),
    )
  })

  test('renders the menu container as the gated entry with the mini pill Down route', async () => {
    await renderMoreWithProbes()
    const container = findMenuGate()

    expect(container).toBeTruthy()
    expect(container?.props.focusable).toBe(true)
    expect(container?.props.hasTVPreferredFocus).toBe(false)
    expect(container?.props.nextFocusDown).toBe(MINI_PILL_TAG)
  })

  test('routes the container Up to the header escape target when no page action is registered natively', async () => {
    await renderMoreWithProbes()

    expect(findMenuGate()?.props.nextFocusUp).toBe(HEADER_ESCAPE_TAG)
  })

  test('registers the menu container in the pageList focus target slot', async () => {
    const { getByTestId } = await renderMoreWithProbes()

    expect(getByTestId(PAGE_LIST_PROBE_ID)).toHaveTextContent(String(MENU_CONTAINER_TAG))
  })

  test('exits the entered menu list on hardware Back and restores the container', async () => {
    await renderMoreWithProbes({ ctx: appCtx })
    await enterMenu()

    expect(getMenuRow('Офлайн').props.focusable).toBe(true)

    const handled = await pressHardwareBack()

    expect(handled).toBe(true)
    expect(findMenuGate()?.props.focusable).toBe(true)
    expect(findMenuGate()?.props.hasTVPreferredFocus).toBe(true)
    expect(getMenuRow('Офлайн').props.focusable).toBe(false)
  })

  test('shows the TV hint chip for the closed and entered menu states', async () => {
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    try {
      await renderMoreWithProbes()
      await act(async () => {
        findMenuGate()?.props.onFocus?.()
      })

      expect(screen.getByText('Ок')).toBeTruthy()
      expect(screen.getByText('открыть')).toBeTruthy()

      await enterMenu()

      expect(screen.getByText('Назад')).toBeTruthy()
      expect(screen.getByText('выйти')).toBeTruthy()
      expect(screen.queryByText('Ок')).toBeNull()
    } finally {
      restoreIsTV.mockRestore()
    }
  })
})
