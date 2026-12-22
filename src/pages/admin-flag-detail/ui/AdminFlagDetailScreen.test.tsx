import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { featureFlagsMocks, usersMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { formatRelativeDate } from 'shared/lib/format'
import {
  findListFocusContainer,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { AdminFlagDetailScreen } from './AdminFlagDetailScreen'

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

const mockFindFlags = jest.fn()
const mockRemove = jest.fn()
const mockSetOverride = jest.fn()
const mockDeleteOverride = jest.fn()
const mockFindOverrides = jest.fn()
const mockFindUsers = jest.fn()
const mockBack = jest.fn()

jest.mock('shared/api', () => ({
  featureFlagsApi: {
    getFeatureFlags: () => ({
      featureFlagsControllerDeleteOverride: mockDeleteOverride,
      featureFlagsControllerFindAll: mockFindFlags,
      featureFlagsControllerFindOverrides: mockFindOverrides,
      featureFlagsControllerRemove: mockRemove,
      featureFlagsControllerSetOverride: mockSetOverride,
    }),
  },
  usersApi: {
    getUsers: () => ({ usersControllerFindAll: mockFindUsers }),
  },
}))

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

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
    useLocalSearchParams: () => ({ id: 'read' }),
    useRouter: () => ({ back: mockBack, push: jest.fn() }),
  }
})

jest.mock('entities/auth', () => ({ useRequireAdminRole: () => undefined }))

const buildFlags = (enabled = true) =>
  featureFlagsMocks.getFeatureFlagsControllerFindAllResponseMock({
    flags: [
      featureFlagsMocks.getFeatureFlagsControllerCreateResponseMock({
        enabled,
        id: 'read',
        key: 'read',
        title: 'Читать',
      }),
    ],
  })

const buildOverride = (value: 'deny' | 'grant') =>
  featureFlagsMocks.getFeatureFlagsControllerFindOverridesResponseMock({
    overrides: [{ createdAt: '2024-01-01T00:00:00Z', flagId: 'read', userId: 'u1', value }],
  }).overrides[0]

const buildUsers = () =>
  usersMocks.getUsersControllerFindAllResponseMock({
    count: 1,
    users: [{ email: 'ivan@test.ru', id: 'u1', name: 'Иван', role: 'user', username: 'ivan' }],
  })

describe('<AdminFlagDetailScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFindFlags.mockResolvedValue(buildFlags())
    mockFindUsers.mockResolvedValue(buildUsers())
    mockFindOverrides.mockResolvedValue({ overrides: [] })
    mockRemove.mockResolvedValue(undefined)
    mockSetOverride.mockResolvedValue(undefined)
    mockDeleteOverride.mockResolvedValue(undefined)
  })

  test('renders the flag card and the user list', async () => {
    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(await findByText('Читать')).toBeTruthy()
    expect(await findByText('read')).toBeTruthy()
    expect(await findByText('Иван')).toBeTruthy()
    expect(await findByText('ivan@test.ru')).toBeTruthy()
  })

  test('renders existing overrides with the resolved user, value and date', async () => {
    const override = buildOverride('grant')
    mockFindOverrides.mockResolvedValue({ overrides: [override] })
    mockFindFlags.mockResolvedValue(buildFlags(false))

    const { findAllByText, findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    expect(await findByText('Включён')).toBeTruthy()
    expect(await findByText(formatRelativeDate(Date.parse(override.createdAt)))).toBeTruthy()
    expect(await findByText('Включено · исключение')).toBeTruthy()
    expect(await findAllByText('Иван')).toHaveLength(2)
  })

  test('shows the empty overrides message when there are none', async () => {
    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    expect(await findByText('Пока нет исключений')).toBeTruthy()
  })

  test('shows the overrides load error', async () => {
    mockFindOverrides.mockRejectedValue(new Error('boom'))

    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    expect(await findByText('Не удалось загрузить исключения')).toBeTruthy()
  })

  test('marks an explicit deny override in the state label', async () => {
    mockFindOverrides.mockResolvedValue({ overrides: [buildOverride('deny')] })

    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    expect(await findByText('Выключено · исключение')).toBeTruthy()
  })

  test('keeps the stale overrides list and shows an inline error when refetch fails', async () => {
    mockFindOverrides
      .mockResolvedValueOnce({ overrides: [buildOverride('grant')] })
      .mockRejectedValueOnce(new Error('boom'))
    mockFindFlags.mockResolvedValue(buildFlags(false))

    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    expect(await findByText('Включён')).toBeTruthy()

    // Async queries are awaited OUTSIDE act: RNTL's `findBy*` disables
    // IS_REACT_ACT_ENVIRONMENT for its whole run, so awaiting it inside an act
    // scope leaves React's act queue open while the flag is off.
    const exceptionRow = await findByText('Включено · исключение')
    await act(async () => {
      await fireEvent.press(exceptionRow)
    })

    expect(await findByText('Не удалось загрузить исключения')).toBeTruthy()
    expect(await findByText('Включён')).toBeTruthy()
  })

  test('toggles a user on by granting when the flag is globally disabled', async () => {
    mockFindFlags.mockResolvedValue(buildFlags(false))

    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    const disabledRow = await findByText('Выключено')
    await act(async () => {
      await fireEvent.press(disabledRow)
    })

    await waitFor(() =>
      expect(mockSetOverride).toHaveBeenCalledWith('read', 'u1', { value: 'grant' }),
    )
  })

  test('toggles a user off by denying when the flag is globally enabled', async () => {
    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    const enabledRow = await findByText('Включено')
    await act(async () => {
      await fireEvent.press(enabledRow)
    })

    await waitFor(() =>
      expect(mockSetOverride).toHaveBeenCalledWith('read', 'u1', { value: 'deny' }),
    )
  })

  test('toggles a user on by clearing the override when the flag is globally enabled', async () => {
    mockFindOverrides.mockResolvedValue({ overrides: [buildOverride('deny')] })

    const { findByText } = await renderWithProviders(<AdminFlagDetailScreen />)

    const denyRow = await findByText('Выключено · исключение')
    await act(async () => {
      await fireEvent.press(denyRow)
    })

    await waitFor(() => expect(mockDeleteOverride).toHaveBeenCalledWith('read', 'u1'))
  })

  test('deletes the flag after confirmation from the header', async () => {
    const { findByLabelText, findByText, getAllByText } = await renderWithProviders(
      <AdminFlagDetailScreen />,
    )
    const deleteAction = await findByLabelText('Удалить')
    await act(async () => {
      await fireEvent.press(deleteAction)
    })

    expect(await findByText('Удалить флаг?')).toBeTruthy()
    const confirmButtons = getAllByText('Удалить', { includeHiddenElements: true })
    await act(async () => {
      await fireEvent.press(confirmButtons[confirmButtons.length - 1])
    })

    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('read'))
    await waitFor(() => expect(mockBack).toHaveBeenCalled())
  })
})

describe('<AdminFlagDetailScreen> web roving user list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves toggle rows, skips the list on Tab and follows the admin page chain', async () => {
    mockFindUsers.mockResolvedValue(
      usersMocks.getUsersControllerFindAllResponseMock({
        count: 2,
        users: [
          { email: 'ivan@test.ru', id: 'u1', name: 'Иван', role: 'user', username: 'ivan' },
          { email: 'petr@test.ru', id: 'u2', name: 'Пётр', role: 'user', username: 'petr' },
        ],
      }),
    )
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const renderTree = (probeVersion: number) => (
      <>
        <AdminFlagDetailScreen />
        <FocusChainProbe
          slot='pageAction'
          key={`page-action-${probeVersion}`}
          node={pageActionNode as unknown as ViewInstance}
        />
        <FocusChainProbe
          slot='miniPill'
          key={`mini-pill-${probeVersion}`}
          node={miniPillNode as unknown as ViewInstance}
        />
      </>
    )
    const { findByText, rerender } = await renderWithProviders(renderTree(1), { ctx })
    await findByText('Иван')
    await findByText('Пётр')
    await rerender(renderTree(2))
    const getRows = () =>
      screen
        .getAllByRole('button')
        .filter(button => button.props.accessibilityState?.checked !== undefined)
    const baseBackground = StyleSheet.flatten(getRows()[1]?.props.style)?.backgroundColor

    expect(getRows()[0]?.props.tabIndex).toBe(0)
    expect(getRows()[1]?.props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      getRows()[0]?.props.onFocus()
    })
    expect(StyleSheet.flatten(getRows()[0]?.props.style)?.backgroundColor).not.toBe(baseBackground)
    expect(StyleSheet.flatten(getRows()[1]?.props.style)?.backgroundColor).toBe(baseBackground)

    await pressListFocusKey('ArrowDown')
    expect(getRows()[1]?.props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(getRows()[0]?.props.tabIndex).toBe(0)

    await act(async () => {
      getRows()[0]?.props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(getRows()[1]?.props.tabIndex).toBe(0)

    await act(async () => {
      getRows()[0]?.props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(getRows()[0]?.props.tabIndex).toBe(0)
      expect(getRows()[1]?.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(getRows()[0]?.props.style)?.backgroundColor).toBe(baseBackground)
    } finally {
      env.restore()
    }
  })
})
