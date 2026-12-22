import { act, renderHook } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { installFakePointerMedia } from 'shared/lib/testing'
import { useOnboardingPlatform } from './platformSkip'

describe('useOnboardingPlatform', () => {
  let restorePlatform: () => void
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
  })

  afterEach(() => {
    restorePlatform()
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('flips isNonTouch live when the browser pointer switches both ways', async () => {
    const media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { result } = await renderHook(() => useOnboardingPlatform())

      expect(result.current).toEqual({ isNonTouch: true, isTv: false, isWeb: true })

      await act(async () => {
        media.set({ fine: false, hover: false })
      })
      expect(result.current).toEqual({ isNonTouch: false, isTv: false, isWeb: true })

      await act(async () => {
        media.set({ fine: true, hover: true })
      })
      expect(result.current).toEqual({ isNonTouch: true, isTv: false, isWeb: true })
    } finally {
      media.restore()
    }
  })

  test('unsubscribes from media queries on unmount', async () => {
    const media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { unmount } = await renderHook(() => useOnboardingPlatform())

      expect(media.listenerCount()).toBeGreaterThan(0)

      await act(async () => {
        unmount()
      })
      expect(media.listenerCount()).toBe(0)
    } finally {
      media.restore()
    }
  })
})
