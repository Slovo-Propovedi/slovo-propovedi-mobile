import { createCtx } from '@reatom/framework'
import { act, fireEvent } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { featureFlagsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { AdminFlagsScreen } from './AdminFlagsScreen'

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
  featureFlagsApi: {
    getFeatureFlags: () => ({ featureFlagsControllerFindAll: mockFindAll }),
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

jest.mock('entities/auth', () => ({ useRequireAdminRole: () => undefined }))

const createFlags = (ids: string[]) =>
  featureFlagsMocks.getFeatureFlagsControllerFindAllResponseMock({
    flags: ids.map(id =>
      featureFlagsMocks.getFeatureFlagsControllerCreateResponseMock({
        enabled: id === 'read',
        id,
        key: id,
        title: `Флаг ${id}`,
      }),
    ),
  })

describe('<AdminFlagsScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders flags with key and enabled badge', async () => {
    mockFindAll.mockResolvedValue(createFlags(['read']))

    const { findByText } = await renderWithProviders(<AdminFlagsScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(await findByText('Флаг read')).toBeTruthy()
    expect(await findByText('read')).toBeTruthy()
    expect(await findByText('Включён')).toBeTruthy()
  })

  test('navigates to the detail screen on row press', async () => {
    mockFindAll.mockResolvedValue(createFlags(['read']))

    const { findByText } = await renderWithProviders(<AdminFlagsScreen />)
    fireEvent.press(await findByText('Флаг read'))

    expect(mockPush).toHaveBeenCalledWith({ params: { id: 'read' }, pathname: '/admin/flags/[id]' })
  })

  test('navigates to the create screen from the header button', async () => {
    mockFindAll.mockResolvedValue(createFlags([]))

    const { findByLabelText, findByText } = await renderWithProviders(<AdminFlagsScreen />)

    expect(await findByText('Флаги')).toBeTruthy()
    fireEvent.press(await findByLabelText('Создать флаг'))

    expect(mockPush).toHaveBeenCalledWith('/admin/flags/create')
  })

  test('shows the empty state when there are no flags', async () => {
    mockFindAll.mockResolvedValue(createFlags([]))

    const { findByText } = await renderWithProviders(<AdminFlagsScreen />)

    expect(await findByText('Флагов пока нет')).toBeTruthy()
  })

  test('shows skeleton rows while the list loads', async () => {
    mockFindAll.mockReturnValue(new Promise(() => undefined))

    const { findAllByTestId, findByText } = await renderWithProviders(<AdminFlagsScreen />)

    expect(await findByText('Флаги')).toBeTruthy()
    expect((await findAllByTestId('admin-skeleton-row')).length).toBeGreaterThan(0)
  })
})

describe('<AdminFlagsScreen> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves rows, skips the list on Tab and follows the admin page chain', async () => {
    mockFindAll.mockResolvedValue(createFlags(['read', 'write']))
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const { findByText } = await renderWithProviders(
      <>
        <AdminFlagsScreen />
        <FocusChainProbe slot='pageAction' node={pageActionNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    await findByText('Флаг read')
    await findByText('Флаг write')
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Флаг write').props.style,
    )?.backgroundColor

    expect(findRowedElement('Флаг read').props.tabIndex).toBe(0)
    expect(findRowedElement('Флаг write').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Флаг read').props.onFocus()
    })
    expect(StyleSheet.flatten(findRowedElement('Флаг read').props.style)?.backgroundColor).not.toBe(
      baseBackground,
    )
    expect(StyleSheet.flatten(findRowedElement('Флаг write').props.style)?.backgroundColor).toBe(
      baseBackground,
    )

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Флаг write').props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Флаг write').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Флаг read').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Флаг read').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Флаг read').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Флаг read').props.tabIndex).toBe(0)
      expect(findRowedElement('Флаг write').props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Флаг read').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
