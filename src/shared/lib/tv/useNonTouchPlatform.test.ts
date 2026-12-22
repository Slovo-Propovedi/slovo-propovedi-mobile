import { act, renderHook } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { type FakePointerMedia, installFakePointerMedia } from '../testing/pointerMedia.test-helper'
import { useNonTouchPlatform } from './isNonTouchPlatform'

describe('useNonTouchPlatform', () => {
  let restorePlatform: () => void
  let isTvSpy: jest.SpyInstance
  let media: FakePointerMedia | undefined

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
  })

  afterEach(() => {
    media?.restore()
    media = undefined
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('flips desktop to mobile and back live without a reload', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { result } = await renderHook(() => useNonTouchPlatform())

      expect(result.current).toBe(true)

      await act(async () => {
        media?.set({ fine: false, hover: false })
      })
      expect(result.current).toBe(false)

      await act(async () => {
        media?.set({ fine: true, hover: true })
      })
      expect(result.current).toBe(true)
    } finally {
      restorePlatform()
    }
  })

  test('reacts to a hover-only transition', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    media = installFakePointerMedia({ fine: false, hover: false })
    try {
      const { result } = await renderHook(() => useNonTouchPlatform())

      expect(result.current).toBe(false)

      await act(async () => {
        media?.set({ hover: true })
      })
      expect(result.current).toBe(true)
    } finally {
      restorePlatform()
    }
  })

  test('unsubscribes from both media queries on unmount', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { unmount } = await renderHook(() => useNonTouchPlatform())

      expect(media.listenerCount()).toBeGreaterThan(0)

      await act(async () => {
        unmount()
      })
      expect(media.listenerCount()).toBe(0)
    } finally {
      restorePlatform()
    }
  })

  test('stays false on native platforms without subscribing', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
    media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { result } = await renderHook(() => useNonTouchPlatform())

      expect(result.current).toBe(false)
      expect(media.listenerCount()).toBe(0)
    } finally {
      restorePlatform()
    }
  })

  test('stays true on TV even with touch-primary media', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
    isTvSpy.mockReturnValue(true)
    media = installFakePointerMedia({ fine: false, hover: false })
    try {
      const { result } = await renderHook(() => useNonTouchPlatform())

      expect(result.current).toBe(true)
    } finally {
      restorePlatform()
    }
  })

  test('stays inert without a matchMedia implementation', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'window', { configurable: true, value: {}, writable: true })
    try {
      const { result } = await renderHook(() => useNonTouchPlatform())

      expect(result.current).toBe(true)
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
      restorePlatform()
    }
  })
})
