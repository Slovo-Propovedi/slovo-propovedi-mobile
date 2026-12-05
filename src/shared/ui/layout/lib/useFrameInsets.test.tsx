import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import { recordInsets, resetInsetsCacheForTests } from './insetsCache'
import { recordFrameOnly } from './insetsCacheFrame'
import { useFrameInsets } from './useFrameInsets'

// The Android hook is a store subscriber; jest-expo runs as iOS, where the real
// hook is a constant `null`. Simulate the Android path with the real store so a
// delivery updates the frame and its insets together.
jest.mock('./useNativeWindowFrame', () => {
  const react = jest.requireActual('react')
  const frame = jest.requireActual('./insetsCacheFrame')
  const listeners = jest.requireActual('./insetsCacheListeners')

  return {
    useNativeWindowFrame: () =>
      react.useSyncExternalStore(listeners.subscribeToInsetsCache, frame.getLatestWindowFrame),
  }
})

const PORTRAIT_FRAME = { height: 844, width: 390 }
const LANDSCAPE_FRAME = { height: 390, width: 844 }
const PORTRAIT = { bottom: 34, left: 0, right: 0, top: 47 }
const LANDSCAPE = { bottom: 0, left: 44, right: 0, top: 0 }
const NATIVE_EVENT = 'native-event'

describe('useFrameInsets', () => {
  beforeEach(() => {
    resetInsetsCacheForTests()
  })

  test('returns null without a trusted frame', async () => {
    const { result } = await renderHookWithProviders(() => useFrameInsets())

    expect(result.current).toBeNull()
  })

  test('pairs the frame with the insets of its own orientation in one update', async () => {
    const { result } = await renderHookWithProviders(() => useFrameInsets())
    expect(result.current).toBeNull()

    await act(async () => {
      recordInsets(LANDSCAPE, LANDSCAPE_FRAME.width, LANDSCAPE_FRAME.height, NATIVE_EVENT)
    })

    // The delivery writes the frame and the slot of the frame's own orientation
    // in one notification; the hook reads that pair, so the wrapper padding and
    // the frame consumers cannot land in separate commits.
    expect(result.current).toEqual(LANDSCAPE)
  })

  test('returns null for a frame whose orientation was never visited', async () => {
    // A trusted frame can land without a usable slot only when the delivery was
    // all-zero (the frame itself is recorded, the slot is not).
    await act(async () => {
      recordInsets(
        { bottom: 0, left: 0, right: 0, top: 0 },
        PORTRAIT_FRAME.width,
        PORTRAIT_FRAME.height,
        NATIVE_EVENT,
      )
    })

    const { result } = await renderHookWithProviders(() => useFrameInsets())

    expect(result.current).toBeNull()
  })

  test('follows the slot of the new frame after a rotation', async () => {
    await act(async () => {
      recordInsets(PORTRAIT, PORTRAIT_FRAME.width, PORTRAIT_FRAME.height, NATIVE_EVENT)
    })
    const { result } = await renderHookWithProviders(() => useFrameInsets())
    expect(result.current).toEqual(PORTRAIT)

    await act(async () => {
      recordInsets(LANDSCAPE, LANDSCAPE_FRAME.width, LANDSCAPE_FRAME.height, NATIVE_EVENT)
    })

    expect(result.current).toEqual(LANDSCAPE)
  })

  test('reads the cached slot of an early frame-only record', async () => {
    // Both orientations were visited this session, so their slots are cached.
    await act(async () => {
      recordInsets(PORTRAIT, PORTRAIT_FRAME.width, PORTRAIT_FRAME.height, NATIVE_EVENT)
      recordInsets(LANDSCAPE, LANDSCAPE_FRAME.width, LANDSCAPE_FRAME.height, NATIVE_EVENT)
      // The early rotation event writes ONLY the frame (no insets in payload):
      // the hook must flip to the portrait slot without a dispatch.
      recordFrameOnly(PORTRAIT_FRAME.width, PORTRAIT_FRAME.height)
    })

    const { result } = await renderHookWithProviders(() => useFrameInsets())

    expect(result.current).toEqual(PORTRAIT)
  })

  test('an early frame-only record leaves an unvisited orientation to the fallback', async () => {
    await act(async () => {
      recordInsets(PORTRAIT, PORTRAIT_FRAME.width, PORTRAIT_FRAME.height, NATIVE_EVENT)
      recordFrameOnly(LANDSCAPE_FRAME.width, LANDSCAPE_FRAME.height)
    })

    const { result } = await renderHookWithProviders(() => useFrameInsets())

    // No slot for the new orientation: the wrapper falls back to
    // `useOrientationInsets()` — exactly today's behavior until the dispatch
    // lands and writes the slot.
    expect(result.current).toBeNull()
  })
})
