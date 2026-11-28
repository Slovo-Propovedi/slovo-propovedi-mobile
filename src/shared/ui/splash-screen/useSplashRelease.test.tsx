import { act, renderHook } from '@testing-library/react-native'
import * as SplashScreen from 'expo-splash-screen'
import { SPLASH_FALLBACK_MS, useSplashRelease } from './useSplashRelease'

let mockPathname = '/listen'

jest.mock('expo-router', () => ({
  usePathname: () => mockPathname,
}))

jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(() => Promise.resolve()),
}))

describe('useSplashRelease', () => {
  const hideAsync = SplashScreen.hideAsync as jest.MockedFunction<typeof SplashScreen.hideAsync>

  beforeEach(() => {
    jest.useFakeTimers()
    hideAsync.mockClear()
    mockPathname = '/listen'
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('waits for the start screen gate on the default route', async () => {
    await renderHook(() => useSplashRelease())

    expect(hideAsync).not.toHaveBeenCalled()
  })

  test('waits while the router still resolves the index redirect', async () => {
    mockPathname = '/'

    await renderHook(() => useSplashRelease())

    expect(hideAsync).not.toHaveBeenCalled()
  })

  test('releases on a route that has no gate', async () => {
    mockPathname = '/listen/playlist'

    await renderHook(() => useSplashRelease())

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('releases by the fallback when the gate never reports', async () => {
    await renderHook(() => useSplashRelease())

    await act(async () => {
      jest.advanceTimersByTime(SPLASH_FALLBACK_MS)
    })

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('drops the fallback on unmount', async () => {
    const { unmount } = await renderHook(() => useSplashRelease())

    await act(async () => unmount())
    await act(async () => {
      jest.advanceTimersByTime(SPLASH_FALLBACK_MS)
    })

    expect(hideAsync).not.toHaveBeenCalled()
  })
})
