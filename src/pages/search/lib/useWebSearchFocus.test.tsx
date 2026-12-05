import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isSearchFieldFocusedAtom } from 'features/sermon-search/@x/barMorph'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks'
import { useWebSearchFocus } from './useWebSearchFocus'

let mockWindowWidth = 400
let mockWindowHeight = 800

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

describe('useWebSearchFocus', () => {
  beforeEach(() => {
    mockWindowWidth = 400
    mockWindowHeight = 800
  })

  test('writes the focus flag on mobile web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const ctx = getSharedTestCtx()
    try {
      const { result } = await renderHookWithProviders(() => useWebSearchFocus(), { ctx })

      await act(async () => {
        result.current(true)
      })
      expect(ctx.get(isSearchFieldFocusedAtom)).toBe(true)

      await act(async () => {
        result.current(false)
      })
      expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the flag untouched on native', async () => {
    const ctx = getSharedTestCtx()
    const { result } = await renderHookWithProviders(() => useWebSearchFocus(), { ctx })

    await act(async () => {
      result.current(true)
    })

    // Native suppresses the lift for the whole route; it never needs the flag.
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })

  test('writes the focus flag in the wide layout on mobile web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const ctx = getSharedTestCtx()
    mockWindowWidth = 1024
    mockWindowHeight = 800
    try {
      const { result } = await renderHookWithProviders(() => useWebSearchFocus(), { ctx })

      await act(async () => {
        result.current(true)
      })

      // The wide layout hosts the same typing surface, so its focus gates the
      // suppression exactly like the compact one.
      expect(ctx.get(isSearchFieldFocusedAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the focus flag when the window turns wide while focused', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const ctx = getSharedTestCtx()
    try {
      const { rerender, result } = await renderHookWithProviders(() => useWebSearchFocus(), { ctx })

      await act(async () => {
        result.current(true)
      })
      expect(ctx.get(isSearchFieldFocusedAtom)).toBe(true)

      mockWindowWidth = 1024
      mockWindowHeight = 800
      await act(async () => {
        rerender(undefined)
      })

      // The field stays focused across the layout switch: the flag keeps
      // gating the web suppression in the wide layout too.
      expect(ctx.get(isSearchFieldFocusedAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
    }
  })
})
