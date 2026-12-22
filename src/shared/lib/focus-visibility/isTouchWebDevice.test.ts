import { act, renderHook } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { type FakePointerMedia, installFakePointerMedia } from '../testing/pointerMedia.test-helper'
import { isTouchWebDevice, useTouchWebDevice } from './isTouchWebDevice'

const originalNavigator = globalThis.navigator
const originalWindow = globalThis.window

const setNavigatorTouchPoints = (maxTouchPoints: number) => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints },
  })
}

const setPointerMedia = ({ fine, hover }: { fine: boolean; hover: boolean }) => {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      matchMedia: (query: string) => ({
        matches: query === '(pointer: fine)' ? fine : query === '(hover: hover)' ? hover : false,
      }),
    },
    writable: true,
  })
}

describe('isTouchWebDevice', () => {
  afterEach(() => {
    Platform.OS = 'web'
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: originalNavigator,
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: originalWindow,
      writable: true,
    })
  })

  test('is touch when the primary pointer is coarse and hover is unavailable', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(5)
    setPointerMedia({ fine: false, hover: false })

    expect(isTouchWebDevice()).toBe(true)
  })

  test('is touch when the browser reports no desktop pointer at all', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(0)
    setPointerMedia({ fine: false, hover: false })

    expect(isTouchWebDevice()).toBe(true)
  })

  test('is not touch on desktop web with a fine pointer', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(0)
    setPointerMedia({ fine: true, hover: true })

    expect(isTouchWebDevice()).toBe(false)
  })

  test('stays non-touch on a desktop with a touchscreen (fine pointer + touch points)', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(5)
    setPointerMedia({ fine: true, hover: true })

    expect(isTouchWebDevice()).toBe(false)
  })

  test('stays non-touch when hover is available without a fine primary pointer', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(5)
    setPointerMedia({ fine: false, hover: true })

    expect(isTouchWebDevice()).toBe(false)
  })

  test('is not touch outside web even with a touch-primary pointer', () => {
    Platform.OS = 'android'
    setNavigatorTouchPoints(5)
    setPointerMedia({ fine: false, hover: false })

    expect(isTouchWebDevice()).toBe(false)
  })

  test('stays false without window or navigator', () => {
    Platform.OS = 'web'
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: undefined })
    Object.defineProperty(globalThis, 'window', { configurable: true, value: undefined })

    expect(isTouchWebDevice()).toBe(false)
  })
})

describe('useTouchWebDevice', () => {
  let restorePlatform: () => void
  let media: FakePointerMedia

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
  })

  afterEach(() => {
    media?.restore()
    restorePlatform()
  })

  test('re-renders on media changes in both directions without a reload', async () => {
    media = installFakePointerMedia({ fine: true, hover: true })
    const { result } = await renderHook(() => useTouchWebDevice())

    expect(result.current).toBe(false)

    await act(async () => {
      media.set({ fine: false, hover: false })
    })
    expect(result.current).toBe(true)

    await act(async () => {
      media.set({ fine: true, hover: true })
    })
    expect(result.current).toBe(false)
  })

  test('notifies on a hover-only change and unsubscribes on unmount', async () => {
    media = installFakePointerMedia({ fine: false, hover: false })
    const { result, unmount } = await renderHook(() => useTouchWebDevice())

    expect(result.current).toBe(true)
    expect(media.listenerCount()).toBeGreaterThan(0)

    await act(async () => {
      media.set({ hover: true })
    })
    expect(result.current).toBe(false)

    await act(async () => {
      unmount()
    })
    expect(media.listenerCount()).toBe(0)
  })
})
