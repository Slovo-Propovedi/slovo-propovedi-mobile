import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { ColorRow } from './ColorRow'

const LABEL = 'Основной цвет'
const HEX = '#112233'
const REGENERATE_LABEL = 'Перегенерировать основной цвет'

const renderRow = (overrides: Partial<Parameters<typeof ColorRow>[0]> = {}) => {
  const onChange = jest.fn()
  const onOpenPalette = jest.fn()
  const onRecalculate = jest.fn()
  const onToggleEyedropper = jest.fn()

  return {
    onChange,
    onOpenPalette,
    onRecalculate,
    onToggleEyedropper,
    render: renderWithProviders(
      <ColorRow
        color={HEX}
        label={LABEL}
        isSampling={false}
        onChange={onChange}
        isRecalculating={false}
        isEyedropperBusy={false}
        onOpenPalette={onOpenPalette}
        onRecalculate={onRecalculate}
        regenerateLabel={REGENERATE_LABEL}
        onToggleEyedropper={onToggleEyedropper}
        {...overrides}
      />,
    ),
  }
}

describe('<ColorRow>', () => {
  test('renders the server color and opens the palette from the swatch', async () => {
    const { onOpenPalette, render } = renderRow()
    await render

    expect(screen.getByText('#')).toBeTruthy()
    expect(screen.getByLabelText(`HEX: ${LABEL}`).props.value).toBe('112233')

    await fireEvent.press(screen.getByLabelText(`Палитра: ${LABEL}`))
    expect(onOpenPalette).toHaveBeenCalledTimes(1)
  })

  test('edits only six digits behind a static hash prefix', async () => {
    const { render } = renderRow()
    await render

    const input = screen.getByLabelText(`HEX: ${LABEL}`)
    expect(input.props.maxLength).toBe(6)
    expect(input.props.value).not.toContain('#')

    await fireEvent.changeText(input, '#00FF00')

    expect(screen.getByLabelText(`HEX: ${LABEL}`).props.value).toBe('00FF00')
  })

  test('commits a valid edited hex value', async () => {
    const { onChange, render } = renderRow()
    await render

    const input = screen.getByLabelText(`HEX: ${LABEL}`)
    await fireEvent.changeText(input, '00FF00')
    await fireEvent(input, 'blur')

    expect(onChange).toHaveBeenCalledWith('#00ff00')
  })

  test('drops an invalid hex value and keeps the old color', async () => {
    const { onChange, render } = renderRow()
    await render

    const input = screen.getByLabelText(`HEX: ${LABEL}`)
    await fireEvent.changeText(input, 'zzzzzz')
    await fireEvent(input, 'blur')

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByLabelText(`HEX: ${LABEL}`).props.value).toBe('112233')
  })

  test('toggles the row eyedropper', async () => {
    const { onToggleEyedropper, render } = renderRow()
    await render

    await fireEvent.press(screen.getByLabelText(`Пипетка: ${LABEL}`))

    expect(onToggleEyedropper).toHaveBeenCalledTimes(1)
  })

  test('regenerates only this row from its own button', async () => {
    const { onRecalculate, render } = renderRow()
    await render

    await fireEvent.press(screen.getByLabelText(REGENERATE_LABEL))

    expect(onRecalculate).toHaveBeenCalledTimes(1)
  })

  test('disables the regenerate button while this row is busy', async () => {
    const { render } = renderRow({ isRecalculating: true })
    await render

    expect(screen.getByLabelText(REGENERATE_LABEL)).toBeDisabled()
  })
})
