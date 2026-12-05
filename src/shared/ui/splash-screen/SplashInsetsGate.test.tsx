import { fireEvent, render } from '@testing-library/react-native'
import * as SplashScreen from 'expo-splash-screen'
import { type TestInstance } from 'test-renderer'
import { SplashInsetsGate } from './SplashInsetsGate'

jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(() => Promise.resolve()),
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
}))

const GATE_PROBE_ID = 'splash-insets-gate'

const fireGateLayout = (probe: TestInstance, x: number, y: number) =>
  fireEvent(probe, 'layout', {
    nativeEvent: { layout: { height: 0, width: 100, x, y } },
  })

describe('<SplashInsetsGate>', () => {
  const hideAsync = SplashScreen.hideAsync as jest.MockedFunction<typeof SplashScreen.hideAsync>

  beforeEach(() => {
    hideAsync.mockClear()
  })

  test('releases the splash on the probe first layout', async () => {
    const { getByTestId } = await render(<SplashInsetsGate />)

    // The native placement already lands the first painted frame at the padded
    // content box, so the first layout is a safe release point.
    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 0)

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('releases only once across later layouts', async () => {
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 0)
    await fireGateLayout(getByTestId(GATE_PROBE_ID), 30, 44)

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })
})
