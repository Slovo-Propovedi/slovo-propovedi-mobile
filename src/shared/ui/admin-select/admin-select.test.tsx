import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { AdminSelect } from './admin-select'

const FIRST = 'Один'
const SECOND = 'Два'
const CLOSE_LABEL = 'Закрыть'
const OPTIONS = [
  { label: FIRST, value: 'one' as const },
  { label: SECOND, value: 'two' as const },
]

const renderSelect = () =>
  renderWithProviders(<AdminSelect value='one' options={OPTIONS} onChange={jest.fn()} />)

describe('<AdminSelect>', () => {
  test('opens the options modal on trigger press', async () => {
    await renderSelect()

    await fireEvent.press(screen.getByText(FIRST))

    expect(screen.getByText(SECOND)).toBeTruthy()
  })

  test('renders a close X that closes the options modal', async () => {
    await renderSelect()
    await fireEvent.press(screen.getByText(FIRST))

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(screen.queryByText(SECOND)).toBeNull()
  })
})
