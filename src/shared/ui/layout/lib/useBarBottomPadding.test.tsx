import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import { resetLatchedBottomInset, useBarBottomPadding } from './useBarBottomPadding'

let mockBottomInset = 0

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({ bottom: mockBottomInset, left: 0, right: 0, top: 0 }),
  }
})

const ORIGINAL_PLATFORM = Platform.OS
const originalNavigator = globalThis.navigator
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14)'
const ANDROID_PLATFORM = 'Linux armv8l'

const setNavigator = (userAgent: string, platform: string, maxTouchPoints = 0) => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints, platform, userAgent },
  })
}

beforeEach(() => {
  mockBottomInset = 0
  resetLatchedBottomInset()
})

afterEach(() => {
  Platform.OS = ORIGINAL_PLATFORM
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: originalNavigator,
  })
})

describe('useBarBottomPadding', () => {
  test('web: desktop/android UA uses the 25px floor', async () => {
    Platform.OS = 'web'
    setNavigator(ANDROID_UA, ANDROID_PLATFORM)

    mockBottomInset = 0
    const noInset = await renderHookWithProviders(() => useBarBottomPadding())
    expect(noInset.result.current).toBe(25)

    mockBottomInset = 10
    const smallInset = await renderHookWithProviders(() => useBarBottomPadding())
    expect(smallInset.result.current).toBe(25)

    mockBottomInset = 34
    const largeInset = await renderHookWithProviders(() => useBarBottomPadding())
    expect(largeInset.result.current).toBe(34)
  })

  test('web: iPhone UA ignores the probe and keeps the 21px islands gap', async () => {
    Platform.OS = 'web'
    setNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'iPhone')

    mockBottomInset = 0
    const noInset = await renderHookWithProviders(() => useBarBottomPadding())
    expect(noInset.result.current).toBe(21)

    mockBottomInset = 34
    const reportedInset = await renderHookWithProviders(() => useBarBottomPadding())
    expect(reportedInset.result.current).toBe(21)
  })

  test('web: iPadOS (MacIntel + touch) ignores the probe and keeps the 21px gap', async () => {
    Platform.OS = 'web'
    setNavigator('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', 'MacIntel', 5)

    mockBottomInset = 34
    const reportedInset = await renderHookWithProviders(() => useBarBottomPadding())
    expect(reportedInset.result.current).toBe(21)
  })

  test('native: the floor applies until the first non-zero delivery', async () => {
    Platform.OS = 'android'
    setNavigator('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'iPhone')

    mockBottomInset = 0
    const { result } = await renderHookWithProviders(() => useBarBottomPadding())

    // A missing/first zero delivery does not gate the chrome: the floor holds.
    expect(result.current).toBe(12)
  })

  test('native: a delivered inset lifts the gap above the floor', async () => {
    Platform.OS = 'android'
    setNavigator(ANDROID_UA, ANDROID_PLATFORM)

    // 3-button navigation.
    mockBottomInset = 48
    const threeButton = await renderHookWithProviders(() => useBarBottomPadding())
    expect(threeButton.result.current).toBe(48)

    resetLatchedBottomInset()
    // Gesture navigation.
    mockBottomInset = 24
    const gesture = await renderHookWithProviders(() => useBarBottomPadding())
    expect(gesture.result.current).toBe(24)
  })

  test('native: a transient zero delivery keeps the latched inset', async () => {
    Platform.OS = 'android'
    setNavigator(ANDROID_UA, ANDROID_PLATFORM)

    mockBottomInset = 48
    const { rerender, result } = await renderHookWithProviders(() => useBarBottomPadding())
    expect(result.current).toBe(48)

    // The bars-hidden wave of the two-wave stream reports 0; the chrome must
    // not sink onto the system bar with it.
    mockBottomInset = 0
    await act(async () => {
      await rerender(undefined)
    })

    expect(result.current).toBe(48)
  })
})
