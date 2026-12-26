import { act, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { setExpandGestureActive } from './expandGestureActivity'
import { useAppStateSnap } from './useAppStateSnap'

const mockListeners: Array<(state: AppStateStatus) => void> = []

const setupAppState = () => {
  mockListeners.length = 0
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    mockListeners.push(listener)
    return { remove: jest.fn() }
  })
}

const emitActive = async () => {
  await act(async () => {
    for (const listener of mockListeners) listener('active')
  })
}

describe('useAppStateSnap', () => {
  beforeEach(() => {
    setExpandGestureActive(false)
    setupAppState()
  })

  afterEach(() => {
    setExpandGestureActive(false)
    jest.restoreAllMocks()
  })

  test('snaps progress to the expanded rest on foreground resume without a drag', async () => {
    const progress = makeMutable(0.5)
    const onSnap = jest.fn()
    await renderHook(() => useAppStateSnap(true, progress, onSnap))

    await emitActive()

    expect(progress.value).toBe(1)
    expect(onSnap).toHaveBeenCalledTimes(1)
  })

  test('does not snap or settle while a drag owns the flight', async () => {
    const progress = makeMutable(0.5)
    const onSnap = jest.fn()
    await renderHook(() => useAppStateSnap(false, progress, onSnap))
    setExpandGestureActive(true)

    await emitActive()

    // A foreground event cannot steal the flight from a held drag: the drag
    // owns progress until its own finalize settles it.
    expect(progress.value).toBe(0.5)
    expect(onSnap).not.toHaveBeenCalled()
  })
})
