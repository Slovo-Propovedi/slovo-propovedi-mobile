import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { BackupFileChooserDialog } from './BackupFileChooserDialog'

const TITLE = 'Выберите резервную копию'
const CLOSE_LABEL = 'Закрыть'
const OPTION = { fileName: 'backup-1.json', label: 'Резервная копия 1' }

describe('<BackupFileChooserDialog>', () => {
  test('renders the title and the options', async () => {
    await renderWithProviders(
      <BackupFileChooserDialog
        visible
        options={[OPTION]}
        onSelect={jest.fn()}
        onDismiss={jest.fn()}
      />,
    )

    expect(screen.getByText(TITLE)).toBeTruthy()
    expect(screen.getByText(OPTION.label)).toBeTruthy()
  })

  test('renders a close X that dismisses the dialog', async () => {
    const onDismiss = jest.fn()
    await renderWithProviders(
      <BackupFileChooserDialog
        visible
        options={[OPTION]}
        onSelect={jest.fn()}
        onDismiss={onDismiss}
      />,
    )

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
