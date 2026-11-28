import { fireEvent, render } from '@testing-library/react-native'
import * as SplashScreen from 'expo-splash-screen'
import { type TestInstance } from 'test-renderer'
import { SplashInsetsGate } from './SplashInsetsGate'

jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(() => Promise.resolve()),
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
}))

const GATE_PROBE_ID = 'splash-insets-gate'

const fireGateLayout = (probe: TestInstance) =>
  fireEvent(probe, 'layout', { nativeEvent: { layout: { height: 0, width: 100, x: 0, y: 0 } } })

describe('<SplashInsetsGate>', () => {
  const hideAsync = SplashScreen.hideAsync as jest.MockedFunction<typeof SplashScreen.hideAsync>

  beforeEach(() => {
    hideAsync.mockClear()
  })

  test('keeps the splash until the first layout', async () => {
    await render(<SplashInsetsGate />)

    expect(hideAsync).not.toHaveBeenCalled()
  })

  test('releases the splash on the first layout', async () => {
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID))

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('releases only once across later layouts', async () => {
    const { getByTestId } = await render(<SplashInsetsGate />)
    const probe = getByTestId(GATE_PROBE_ID)

    await fireGateLayout(probe)
    await fireGateLayout(probe)

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })
})
