import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { sectionsMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { resetInsetsCacheForTests } from 'shared/ui/layout'
import { AdminSectionsScreen } from './AdminSectionsScreen'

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
const mockReorder = jest.fn()
const mockPush = jest.fn()

jest.mock('shared/api', () => ({
  sectionsApi: {
    getSections: () => ({
      reorderSections: mockReorder,
      sectionControllerFindAll: mockFindAll,
    }),
  },
}))

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => () => void | void) => {
    const { useEffect } = jest.requireActual('react') as {
      useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
    }
    useEffect(callback, [callback])
  },
  useRouter: () => ({ push: mockPush }),
}))

// DraggableFlatList is a pure-JS reanimated list; a FlatList passthrough keeps
// the row rendering under test without dragging internals.
jest.mock('react-native-draggable-flatlist', () => {
  const { FlatList } = jest.requireActual('react-native')

  return { __esModule: true, default: FlatList }
})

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
const CREATE_BUTTON_LABEL = 'Создать раздел'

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

const createSection = () =>
  sectionsMocks.getSectionControllerFindOneResponseMock({
    description: null,
    itemsSize: 'large',
    playlists: [],
    title: 'Первый',
    transform: 'high',
  })

describe('<AdminSectionsScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockTopInset = 24
    mockLeftInset = 0
    resetInsetsCacheForTests()
    mockFindAll.mockResolvedValue({
      count: 1,
      sections: [createSection()],
    })
  })

  test('applies the cached top and lateral insets at the screen root', async () => {
    mockLeftInset = 8
    const { getByText } = await renderWithProviders(<AdminSectionsScreen />)

    expect(getByText('INSET_EDGES:top|left|right')).toBeTruthy()
    expect(rootPadding('paddingTop')).toBe(24)
    expect(rootPadding('paddingLeft')).toBe(8)
  })

  test('renders fetched sections with their badges', async () => {
    const { findByText, getByText } = await renderWithProviders(<AdminSectionsScreen />)

    expect(await findByText('Первый')).toBeTruthy()
    expect(getByText('Большой')).toBeTruthy()
    expect(getByText('Высокий')).toBeTruthy()
  })

  test('navigates to the detail screen on row press', async () => {
    const { findByText } = await renderWithProviders(<AdminSectionsScreen />)

    fireEvent.press(await findByText('Первый'))

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        params: { id: expect.any(String) },
        pathname: '/admin/sections/[id]',
      }),
    )
  })

  test('navigates to the create screen from the header button', async () => {
    const { findByLabelText } = await renderWithProviders(<AdminSectionsScreen />)

    fireEvent.press(await findByLabelText(CREATE_BUTTON_LABEL))

    expect(mockPush).toHaveBeenCalledWith('/admin/sections/create')
  })

  test('reloads sections when pulled to refresh', async () => {
    const { findByText } = await renderWithProviders(<AdminSectionsScreen />)
    const refreshControl = findRefreshControl(await findByText('Первый'))

    await act(async () => {
      await refreshControl.props.onRefresh()
    })

    await waitFor(() => expect(mockFindAll).toHaveBeenCalledTimes(2))
  })

  test('shows the create icon button in the header', async () => {
    const { findByRole } = await renderWithProviders(<AdminSectionsScreen />)

    expect(await findByRole('button', { name: CREATE_BUTTON_LABEL })).toBeTruthy()
  })
})
