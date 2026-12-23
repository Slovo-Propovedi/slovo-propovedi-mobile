import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { AutosyncConflictDialog } from './AutosyncConflictDialog'

const TITLE = 'Автосинхронизация'
const CLOSE_LABEL = 'Закрыть'

describe('<AutosyncConflictDialog>', () => {
  test('renders the title and the import choices', async () => {
    await renderWithProviders(
      <AutosyncConflictDialog
        visible
        canImport
        onDismiss={jest.fn()}
        onOverwrite={jest.fn()}
        onImportMerge={jest.fn()}
        onImportReplace={jest.fn()}
      />,
    )

    expect(screen.getByText(TITLE)).toBeTruthy()
    expect(screen.getByText('Импортировать (объединить)')).toBeTruthy()
  })

  test('renders a close X that dismisses the dialog', async () => {
    const onDismiss = jest.fn()
    await renderWithProviders(
      <AutosyncConflictDialog
        visible
        canImport={false}
        onDismiss={onDismiss}
        onOverwrite={jest.fn()}
        onImportMerge={jest.fn()}
        onImportReplace={jest.fn()}
      />,
    )

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
