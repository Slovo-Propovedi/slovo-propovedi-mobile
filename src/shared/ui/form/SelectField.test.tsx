import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { SelectField } from './SelectField'

const LABEL = 'Выбор'
const FIRST = 'Один'
const SECOND = 'Два'
const CLOSE_LABEL = 'Закрыть'
const OPTIONS = [
  { label: FIRST, value: 'one' as const },
  { label: SECOND, value: 'two' as const },
]

const renderField = () =>
  renderWithProviders(
    <SelectField value='one' label={LABEL} options={OPTIONS} onChange={jest.fn()} />,
  )

describe('<SelectField>', () => {
  test('opens the options modal on trigger press', async () => {
    await renderField()

    await fireEvent.press(screen.getByText(FIRST))

    expect(screen.getByText(SECOND)).toBeTruthy()
  })

  test('renders a close X that closes the options modal', async () => {
    await renderField()
    await fireEvent.press(screen.getByText(FIRST))

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(screen.queryByText(SECOND)).toBeNull()
  })
})
