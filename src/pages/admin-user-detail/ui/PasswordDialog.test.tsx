import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme } from 'shared/ui/theme'
import { PasswordDialog } from './PasswordDialog'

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
