import { act, renderHook } from '@testing-library/react-native'
import * as SplashScreen from 'expo-splash-screen'
import {
  markSplashContentHydrated,
  markSplashScreenLaidOut,
  markSplashThemeHydrated,
  resetSplashStateForTests,
} from './splashState'
import { SPLASH_CAP_MS, useSplashRelease } from './useSplashRelease'

let mockPathname = '/listen'

jest.mock('expo-router', () => ({
  usePathname: () => mockPathname,
}))

jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(() => Promise.resolve()),
}))

const markStartScreenReady = async () => {
  await act(async () => {
    markSplashScreenLaidOut()
    markSplashContentHydrated()
    markSplashThemeHydrated()
  })
}

describe('useSplashRelease', () => {
  const hideAsync = SplashScreen.hideAsync as jest.MockedFunction<typeof SplashScreen.hideAsync>

  beforeEach(() => {
    jest.useFakeTimers()
    hideAsync.mockClear()
    resetSplashStateForTests()
    mockPathname = '/listen'
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('waits for the start screen gate and the theme hydration', async () => {
    await renderHook(() => useSplashRelease())

    await act(async () => {
      markSplashScreenLaidOut()
      markSplashContentHydrated()
    })

    expect(hideAsync).not.toHaveBeenCalled()
  })

  test('waits while the router still resolves the index redirect', async () => {
    mockPathname = '/'

    await renderHook(() => useSplashRelease())

    expect(hideAsync).not.toHaveBeenCalled()
  })

  test('releases on a route that has no gate once the theme is hydrated', async () => {
    mockPathname = '/listen/playlist'

    await renderHook(() => useSplashRelease())
    await act(async () => {
      markSplashThemeHydrated()
    })

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('releases once the screen layout, content hydration and theme are ready', async () => {
    await renderHook(() => useSplashRelease())
    await markStartScreenReady()

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('does not use the old 4s fallback before the content is ready', async () => {
    await renderHook(() => useSplashRelease())

    await act(async () => {
      jest.advanceTimersByTime(4000)
    })

    expect(hideAsync).not.toHaveBeenCalled()
  })

  test('releases by the safety cap when the gate never reports', async () => {
    await renderHook(() => useSplashRelease())

    await act(async () => {
      jest.advanceTimersByTime(SPLASH_CAP_MS)
    })

    expect(hideAsync).toHaveBeenCalledTimes(1)
  })

  test('drops the safety cap on unmount', async () => {
    const { unmount } = await renderHook(() => useSplashRelease())

    await act(async () => unmount())
    await act(async () => {
      jest.advanceTimersByTime(SPLASH_CAP_MS)
    })

    expect(hideAsync).not.toHaveBeenCalled()
  })
})
