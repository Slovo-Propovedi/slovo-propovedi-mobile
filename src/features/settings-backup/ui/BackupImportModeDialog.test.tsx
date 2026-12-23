import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { BackupImportModeDialog } from './BackupImportModeDialog'

const TITLE = 'Применить резервную копию'
const CLOSE_LABEL = 'Закрыть'

describe('<BackupImportModeDialog>', () => {
  test('renders the title and both choices', async () => {
    await renderWithProviders(
      <BackupImportModeDialog
        visible
        onMerge={jest.fn()}
        onDismiss={jest.fn()}
        onReplace={jest.fn()}
      />,
    )

    expect(screen.getByText(TITLE)).toBeTruthy()
    expect(screen.getByText('Объединить')).toBeTruthy()
    expect(screen.getByText('Заменить')).toBeTruthy()
  })

  test('renders a close X that dismisses the dialog', async () => {
    const onDismiss = jest.fn()
    await renderWithProviders(
      <BackupImportModeDialog
        visible
        onMerge={jest.fn()}
        onDismiss={onDismiss}
        onReplace={jest.fn()}
      />,
    )

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
