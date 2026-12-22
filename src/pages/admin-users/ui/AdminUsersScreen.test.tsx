import { createCtx } from '@reatom/framework'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { usersMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { AdminUsersScreen } from './AdminUsersScreen'

const FIRST_USER_NAME = 'Пользователь 0'
const USERS_TITLE = 'Пользователи'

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
  usersApi: {
    getUsers: () => ({ usersControllerFindAll: mockFindAll }),
  },
}))

// Stack.Screen renders headerRight so the native-header actions stay queryable.
jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as {
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => unknown
    Fragment: unknown
  }

  return {
    Stack: {
      Screen: ({ options }: { options?: { headerRight?: () => unknown } }) =>
        options?.headerRight
          ? React.createElement(React.Fragment, null, options.headerRight())
          : null,
    },
    useFocusEffect: (callback: () => () => void | void) => {
      const { useEffect } = jest.requireActual('react') as {
        useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
      }
      useEffect(callback, [callback])
    },
    useIsFocused: () => true,
    useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  }
})

const SCROLL_HOST_TYPES = new Set(['RCTScrollView', 'ScrollView'])

const findRefreshControl = (element: TestInstance) => {
  let current: null | TestInstance = element

  while (current !== null) {
    if (SCROLL_HOST_TYPES.has(String(current.type))) return current.props.refreshControl
    current = current.parent
  }

  throw new Error('Expected a scroll host ancestor, none found')
}

const createUsers = (count: number) =>
  usersMocks.getUsersControllerFindAllResponseMock({
    count,
    users: Array.from({ length: count }, (_, index) => ({
      email: `user${index}@test.ru`,
      id: `u${index}`,
      name: `Пользователь ${index}`,
      role: 'user' as const,
      username: `login${index}`,
    })),
  })

describe('<AdminUsersScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders users with role and username badges', async () => {
    mockFindAll.mockResolvedValue(createUsers(1))

    const { findByText } = await renderWithProviders(<AdminUsersScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(await findByText(FIRST_USER_NAME)).toBeTruthy()
    expect(await findByText('user0@test.ru')).toBeTruthy()
    expect(await findByText('Пользователь')).toBeTruthy()
    expect(await findByText('login0')).toBeTruthy()
  })

  test('filters the loaded page by the debounced search term', async () => {
    mockFindAll.mockResolvedValue(createUsers(2))

    const { findByText, getByPlaceholderText, queryByText, unmount } = await renderWithProviders(
      <AdminUsersScreen />,
    )
    await findByText(FIRST_USER_NAME)

    // The search term is applied by a 300ms debounce: let it fire inside act so
    // the filtered list update is not reported as an unwrapped state change.
    await act(async () => {
      await fireEvent.changeText(getByPlaceholderText('Имя, email или логин…'), 'login1')
      await new Promise<void>(resolve => setTimeout(resolve, 350))
    })

    await waitFor(() => expect(queryByText('Пользователь 1')).toBeTruthy())
    await waitFor(() => expect(queryByText(FIRST_USER_NAME)).toBeNull())

    // RNTL's unmount is async and wrapped in act: awaiting it keeps the act
    // scope from staying open past the test.
    await unmount()
  })

  test('navigates to the create screen from the header button', async () => {
    mockFindAll.mockResolvedValue(createUsers(0))

    const { findByLabelText, findByText } = await renderWithProviders(<AdminUsersScreen />)

    expect(await findByText(USERS_TITLE)).toBeTruthy()
    fireEvent.press(await findByLabelText('Создать пользователя'))

    expect(mockPush).toHaveBeenCalledWith('/admin/users/create')
  })

  test('shows the empty state when there are no users', async () => {
    mockFindAll.mockResolvedValue(createUsers(0))

    const { findByText } = await renderWithProviders(<AdminUsersScreen />)

    expect(await findByText('Пользователей пока нет')).toBeTruthy()
  })

  test('shows skeleton rows in the list area while the first page loads', async () => {
    mockFindAll.mockReturnValue(new Promise(() => undefined))

    const { findAllByTestId, findByText } = await renderWithProviders(<AdminUsersScreen />)

    expect(await findByText(USERS_TITLE)).toBeTruthy()
    expect((await findAllByTestId('admin-skeleton-row')).length).toBeGreaterThan(0)
  })

  test('navigates to the detail screen on row press', async () => {
    mockFindAll.mockResolvedValue(createUsers(1))

    const { findByText } = await renderWithProviders(<AdminUsersScreen />)
    fireEvent.press(await findByText(FIRST_USER_NAME))

    expect(mockPush).toHaveBeenCalledWith({ params: { id: 'u0' }, pathname: '/admin/users/[id]' })
  })

  test('reloads the first page when pulled to refresh', async () => {
    mockFindAll.mockResolvedValue(createUsers(0))

    const { findByText } = await renderWithProviders(<AdminUsersScreen />)
    const refreshControl = findRefreshControl(await findByText(USERS_TITLE))

    await act(async () => {
      await refreshControl.props.onRefresh()
    })

    await waitFor(() => expect(mockFindAll).toHaveBeenCalledTimes(2))
  })
})

describe('<AdminUsersScreen> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves rows, skips the list on Tab and follows the admin page chain', async () => {
    mockFindAll.mockResolvedValue(createUsers(2))
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const { findByText } = await renderWithProviders(
      <>
        <AdminUsersScreen />
        <FocusChainProbe slot='pageAction' node={pageActionNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    await findByText('Пользователь 0')
    await findByText('Пользователь 1')
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Пользователь 1').props.style,
    )?.backgroundColor

    expect(findRowedElement('Пользователь 0').props.tabIndex).toBe(0)
    expect(findRowedElement('Пользователь 1').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Пользователь 0').props.onFocus()
    })
    expect(
      StyleSheet.flatten(findRowedElement('Пользователь 0').props.style)?.backgroundColor,
    ).not.toBe(baseBackground)
    expect(
      StyleSheet.flatten(findRowedElement('Пользователь 1').props.style)?.backgroundColor,
    ).toBe(baseBackground)

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Пользователь 1').props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Пользователь 0').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Пользователь 0').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Пользователь 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Пользователь 0').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Пользователь 0').props.tabIndex).toBe(0)
      expect(findRowedElement('Пользователь 1').props.tabIndex).toBe(-1)
      expect(
        StyleSheet.flatten(findRowedElement('Пользователь 0').props.style)?.backgroundColor,
      ).toBe(baseBackground)
    } finally {
      env.restore()
    }
  })
})
