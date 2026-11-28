import { fireEvent, render } from '@testing-library/react-native'
import * as SplashScreen from 'expo-splash-screen'
import { type TestInstance } from 'test-renderer'
import { resetInsetsCacheForTests } from '../layout/lib/insetsCache'
import { SplashInsetsGate } from './SplashInsetsGate'

jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(() => Promise.resolve()),
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
}))

let mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaFrame: () => ({ height: 844, width: 390, x: 0, y: 0 }),
  useSafeAreaInsets: () => mockInsets,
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
    mockInsets = { bottom: 0, left: 0, right: 0, top: 0 }
    resetInsetsCacheForTests()
  })

  test('keeps the splash while the native padding is still missing', async () => {
    mockInsets = { bottom: 0, left: 0, right: 0, top: 30 }
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 0)

    expect(hideAsync).not.toHaveBeenCalled()
  })

  test('releases the splash once the top inset is applied', async () => {
    mockInsets = { bottom: 0, left: 0, right: 0, top: 30 }
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 30)

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('waits for the lateral inset of a landscape cutout', async () => {
    mockInsets = { bottom: 0, left: 44, right: 0, top: 0 }
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 0)
    expect(hideAsync).not.toHaveBeenCalled()

    await fireGateLayout(getByTestId(GATE_PROBE_ID), 44, 0)
    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('releases on the first layout when there is no inset to apply', async () => {
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 0)

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('releases only once across later layouts', async () => {
    const { getByTestId } = await render(<SplashInsetsGate />)

    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 0)
    await fireGateLayout(getByTestId(GATE_PROBE_ID), 0, 0)

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })
})
