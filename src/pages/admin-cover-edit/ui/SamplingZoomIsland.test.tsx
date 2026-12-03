import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { SamplingZoomIsland } from './SamplingZoomIsland'

const ZOOM_OUT_LABEL = 'Уменьшить'
const ZOOM_IN_LABEL = 'Увеличить'

const renderIsland = async (stepIndex: number) => {
  const onStep = jest.fn()
  await renderWithProviders(
    <SamplingZoomIsland bottom={16} onStep={onStep} screenWidth={400} stepIndex={stepIndex} />,
  )

  return { onStep }
}

describe('<SamplingZoomIsland>', () => {
  test('shows 1x and only allows zooming in at the first step', async () => {
    const { onStep } = await renderIsland(0)

    expect(screen.getByText('1x')).toBeTruthy()
    expect(screen.getByRole('button', { name: ZOOM_OUT_LABEL })).toBeDisabled()
    expect(screen.getByRole('button', { name: ZOOM_IN_LABEL })).not.toBeDisabled()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    expect(onStep).toHaveBeenCalledWith(1)
  })

  test('shows a fractional scale and allows stepping both ways', async () => {
    const { onStep } = await renderIsland(1)

    expect(screen.getByText('1.5x')).toBeTruthy()

    await fireEvent.press(screen.getByLabelText(ZOOM_OUT_LABEL))
    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))

    expect(onStep).toHaveBeenNthCalledWith(1, -1)
    expect(onStep).toHaveBeenNthCalledWith(2, 1)
  })

  test('stops zooming in at 4x', async () => {
    const { onStep } = await renderIsland(5)

    expect(screen.getByText('4x')).toBeTruthy()
    expect(screen.getByRole('button', { name: ZOOM_IN_LABEL })).toBeDisabled()
    expect(screen.getByRole('button', { name: ZOOM_OUT_LABEL })).not.toBeDisabled()

    await fireEvent.press(screen.getByLabelText(ZOOM_OUT_LABEL))
    expect(onStep).toHaveBeenCalledWith(-1)
  })
})
