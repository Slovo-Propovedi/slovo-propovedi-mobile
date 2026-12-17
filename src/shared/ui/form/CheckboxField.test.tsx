import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from '../../mocks'
import { CheckboxField } from './CheckboxField'

const LABEL = 'Проповеди недели'

const renderField = (onChange = jest.fn(), value = false) =>
  renderWithProviders(<CheckboxField label={LABEL} value={value} onChange={onChange} />)

describe('<CheckboxField>', () => {
  test('keeps the decorative checkbox out of the TV focus chain', async () => {
    await renderField()

    const checkbox = screen.getByRole('checkbox')
    const row = screen.getByRole('button')

    // The inner checkbox is a visual Pressable with no handler wired to it: on
    // TV it must not take focus (OK would be swallowed) while the row stays the
    // single focusable target that toggles the value.
    expect(checkbox).toHaveProp('focusable', false)
    expect(row).toHaveProp('focusable', true)
  })

  test('toggles the value when the focused row is activated', async () => {
    const onChange = jest.fn()
    await renderField(onChange)

    fireEvent.press(screen.getByRole('button'))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(true)
  })
})
