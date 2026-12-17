import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme } from 'shared/ui/theme'
import { PasswordDialog } from './PasswordDialog'

jest.mock('shared/lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock

const SUBMIT_LABEL = 'Сохранить'
const NEW_PASSWORD_LABEL = 'Новый пароль'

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
    if (!guide) throw new Error('the focus guide was not rendered')

    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 200, width: 320 } } })
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(
      NEW_PASSWORD_LABEL,
    )
  })
})
