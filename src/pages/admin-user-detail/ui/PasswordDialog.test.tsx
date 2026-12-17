import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme } from 'shared/ui/theme'
import { PasswordDialog } from './PasswordDialog'

jest.mock('shared/lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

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
const NEW_PASSWORD_LABEL = 'Новый пароль'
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
})

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  )[0]

describe('<PasswordDialog> TV focus scope', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    mockedRequestNativeFocus.mockClear()
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  test('autofocuses the password input on TV', async () => {
    await renderDialog()
    const guide = findFocusGuide()
    if (!guide) throw new Error(GUIDE_MISSING)

    await act(async () => {
      fireEvent(guide, 'layout', GUIDE_LAYOUT)
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(
      NEW_PASSWORD_LABEL,
    )
  })

  test('corrects Up from Save synchronously onto the password input when native skips it', async () => {
    await renderDialog()
    const guide = findFocusGuide()
    if (!guide) throw new Error(GUIDE_MISSING)
    await act(async () => {
      fireEvent(guide, 'layout', GUIDE_LAYOUT)
    })
    const saveButton = screen.getByRole('button', { name: SUBMIT_LABEL })
    await act(async () => {
      fireEvent(saveButton, 'focus')
    })
    await act(async () => {
      fireEvent(saveButton, 'blur')
    })
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(
      NEW_PASSWORD_LABEL,
    )
  })

  test('does not bounce from the password input to an action on a landing key-up', async () => {
    await renderDialog()
    const guide = findFocusGuide()
    if (!guide) throw new Error(GUIDE_MISSING)
    await act(async () => {
      fireEvent(guide, 'layout', GUIDE_LAYOUT)
    })
    const saveButton = screen.getByRole('button', { name: SUBMIT_LABEL })
    const input = screen.getByLabelText(NEW_PASSWORD_LABEL)
    await act(async () => {
      fireEvent(saveButton, 'focus')
    })
    await act(async () => {
      fireEvent(saveButton, 'blur')
    })
    await act(async () => {
      fireEvent(input, 'focus')
    })
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })
})
