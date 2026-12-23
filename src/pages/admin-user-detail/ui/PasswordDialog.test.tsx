import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { findNodeHandle, Platform } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme } from 'shared/ui/theme'
import { PasswordDialog } from './PasswordDialog'

jest.mock('shared/lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => {
  const ids = new WeakMap<object, number>()
  let nextId = 900
  return {
    ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
    findNodeHandle: (node: unknown) => {
      if (typeof node === 'number') return node
      if (typeof node !== 'object' || node === null) return null
      let id = ids.get(node)
      if (id === undefined) {
        id = nextId
        nextId += 1
        ids.set(node, id)
      }
      return id
    },
  }
})

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [(event: { eventKeyAction?: number; eventType: string }) => void]>
  }
).default

const fireTVEvent = async (event: { eventKeyAction?: number; eventType: string }) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))
  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock

const SUBMIT_LABEL = 'Сохранить'
const CANCEL_LABEL = 'Отмена'
const NEW_PASSWORD_LABEL = 'Новый пароль'
const INPUT_HOST_MISSING = 'the input host was not rendered'
const GUIDE_LAYOUT = { nativeEvent: { layout: { height: 200, width: 320 } } }
const GUIDE_MISSING = 'the focus guide was not rendered'

const renderDialog = (isSubmitting = false) =>
  renderWithProviders(
    <PasswordDialog
      visible
      onClose={jest.fn()}
      isSubmitting={isSubmitting}
      onSubmit={jest.fn(async () => true)}
    />,
  )

describe('<PasswordDialog>', () => {
  test('renders the accent submit label in the themed onPrimary color', async () => {
    await renderDialog()

    // The Save button is filled with `currentTheme.primary`; its label must use
    // the themed onPrimary token (black in the dark theme), not a hardcoded
    // white.
    expect(screen.getByText(SUBMIT_LABEL)).toHaveStyle({ color: DarkTheme.onPrimary })
  })

  // Passwords are opaque: the spaces the user typed are part of the credential.
  test('submits a padded password untouched and validates its raw length', async () => {
    const onSubmit = jest.fn(async () => true)
    const padded = '  secret  '
    await renderWithProviders(
      <PasswordDialog visible onClose={jest.fn()} onSubmit={onSubmit} isSubmitting={false} />,
    )

    await fireEvent.changeText(screen.getByLabelText(NEW_PASSWORD_LABEL), padded)
    await fireEvent.press(screen.getByText(SUBMIT_LABEL))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(padded))
  })

  test('renders a close X that closes the dialog', async () => {
    const onClose = jest.fn()
    await renderWithProviders(
      <PasswordDialog
        visible
        onClose={onClose}
        isSubmitting={false}
        onSubmit={jest.fn(async () => true)}
      />,
    )

    await fireEvent.press(screen.getByLabelText('Закрыть'))

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  )[0]

const findInputHost = () =>
  screen.root?.queryAll(node => node.props.focusable === true && node.props.accessible === false)[0]

const focusElement = async (node: Parameters<typeof fireEvent>[0]) => {
  await act(async () => {
    fireEvent(node, 'focus')
  })
}

describe('<PasswordDialog> TV focus scope', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    mockedRequestNativeFocus.mockClear()
    mockUseTVEventHandler.mockClear()
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  const openDialog = async () => {
    await renderDialog()
    const guide = findFocusGuide()
    if (!guide) throw new Error(GUIDE_MISSING)
    await act(async () => {
      fireEvent(guide, 'layout', GUIDE_LAYOUT)
    })
  }

  test('autofocuses the password input on TV', async () => {
    await openDialog()

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(
      NEW_PASSWORD_LABEL,
    )
  })

  test('points Up from Cancel and Save at the focusable input host', async () => {
    await openDialog()
    const inputTag = findNodeHandle(mockedRequestNativeFocus.mock.calls.at(-1)?.[0])
    const saveButton = screen.getByRole('button', { name: SUBMIT_LABEL })
    const cancelButton = screen.getByRole('button', { name: CANCEL_LABEL })
    const hostTag = saveButton.props.nextFocusUp

    expect(typeof hostTag).toBe('number')
    expect(hostTag).not.toBe(inputTag)
    expect(findInputHost()).toBeTruthy()
    expect(cancelButton.props.nextFocusUp).toBe(hostTag)
  })

  test('focuses the password input when its focusable host receives focus', async () => {
    await openDialog()
    const host = findInputHost()
    if (!host) throw new Error(INPUT_HOST_MISSING)
    mockedRequestNativeFocus.mockClear()

    await focusElement(host)

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(
      NEW_PASSWORD_LABEL,
    )
  })

  test('points the input host Down at the primary Save action', async () => {
    await openDialog()
    const host = findInputHost()
    if (!host) throw new Error(INPUT_HOST_MISSING)
    await focusElement(screen.getByLabelText(NEW_PASSWORD_LABEL))
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'down' })

    const primaryNode = mockedRequestNativeFocus.mock.calls[0]?.[0]
    expect(typeof host.props.nextFocusDown).toBe('number')
    expect(host.props.nextFocusDown).toBe(findNodeHandle(primaryNode))
  })

  test('suppresses the landing key-up bounce off the input after the host focused it', async () => {
    await openDialog()
    const host = findInputHost()
    if (!host) throw new Error(INPUT_HOST_MISSING)
    await focusElement(host)
    await focusElement(screen.getByLabelText(NEW_PASSWORD_LABEL))
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })
})
