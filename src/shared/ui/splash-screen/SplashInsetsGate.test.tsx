import { fireEvent, render } from '@testing-library/react-native'
import { type TestInstance } from 'test-renderer'
import { SplashInsetsGate } from './SplashInsetsGate'
import { getSplashState, resetSplashStateForTests, subscribeToSplashState } from './splashState'

const GATE_PROBE_ID = 'splash-insets-gate'

const fireGateLayout = (probe: TestInstance) =>
  fireEvent(probe, 'layout', {
    nativeEvent: { layout: { height: 0, width: 100, x: 0, y: 0 } },
  })

describe('<SplashInsetsGate>', () => {
  beforeEach(() => {
    resetSplashStateForTests()
  })

  test('reports the start screen laid out on the probe first layout', async () => {
    const { getByTestId } = await render(<SplashInsetsGate />)

    expect(getSplashState().screenLaidOut).toBe(false)

    await fireGateLayout(getByTestId(GATE_PROBE_ID))

    expect(getSplashState().screenLaidOut).toBe(true)
  })

  test('reports the layout only once across later layouts', async () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToSplashState(listener)
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID))
    const notifications = listener.mock.calls.length

    await fireGateLayout(getByTestId(GATE_PROBE_ID))

    expect(listener).toHaveBeenCalledTimes(notifications)
    unsubscribe()
  })
})
