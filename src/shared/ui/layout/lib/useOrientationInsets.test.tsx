import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import { getInsetsForOrientation, recordInsets, resetInsetsCacheForTests } from './insetsCache'
import { INSETS_SETTLE_MS } from './insetsCacheStorm'
import { useOrientationInsets } from './useOrientationInsets'

let mockInsets = { bottom: 0, left: 0, right: 0, top: 24 }
let mockDimensions = { fontScale: 1, height: 844, width: 390 }
let mockFrame = { height: 844, width: 390, x: 0, y: 0 }

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    initialWindowMetrics: null,
    useSafeAreaFrame: () => mockFrame,
    useSafeAreaInsets: () => mockInsets,
  }
})

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockDimensions,
}))

const PORTRAIT_DIMENSIONS = { fontScale: 1, height: 844, width: 390 }
const LANDSCAPE_DIMENSIONS = { fontScale: 1, height: 390, width: 844 }
const PORTRAIT_FRAME = { height: 844, width: 390, x: 0, y: 0 }
const LANDSCAPE_FRAME = { height: 390, width: 844, x: 0, y: 0 }
const PORTRAIT = { bottom: 0, left: 0, right: 0, top: 24 }
const LANDSCAPE = { bottom: 0, left: 44, right: 0, top: 0 }
const ZERO = { bottom: 0, left: 0, right: 0, top: 0 }

describe('useOrientationInsets', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  beforeEach(() => {
    resetInsetsCacheForTests()
    mockInsets = PORTRAIT
    mockDimensions = PORTRAIT_DIMENSIONS
    mockFrame = PORTRAIT_FRAME
  })

  test('falls back to the live delivery for an unvisited orientation', async () => {
    const { result } = await renderHookWithProviders(() => useOrientationInsets())

    expect(result.current).toEqual(PORTRAIT)
  })

  test('rotation applies the cached landscape insets instead of the wave-1 zero', async () => {
    const { rerender, result } = await renderHookWithProviders(() => useOrientationInsets())

    // First landscape visit settles the camera-cutout edge.
    mockInsets = LANDSCAPE
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)
    expect(result.current.left).toBe(44)

    // Back to portrait, then landscape again with the bars-hidden zero wave.
    mockInsets = PORTRAIT
    mockDimensions = PORTRAIT_DIMENSIONS
    mockFrame = PORTRAIT_FRAME
    await rerender(undefined)

    mockInsets = ZERO
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)

    // The cached landscape value holds: the cutout padding never drops to zero.
    expect(result.current).toEqual(LANDSCAPE)
  })

  test('the restored wave replaces the cached value with the settled delivery', async () => {
    const { rerender, result } = await renderHookWithProviders(() => useOrientationInsets())

    mockInsets = LANDSCAPE
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)

    mockInsets = ZERO
    await rerender(undefined)
    expect(result.current.left).toBe(44)

    // The non-empty slot is held until the rotation storm settles.
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + INSETS_SETTLE_MS)
    mockInsets = { bottom: 0, left: 0, right: 48, top: 0 }
    await rerender(undefined)

    expect(result.current).toEqual({ bottom: 0, left: 0, right: 48, top: 0 })
  })

  test('a frame flip alone with unchanged insets never records into the new slot', async () => {
    const { rerender, result } = await renderHookWithProviders(() => useOrientationInsets())

    // The landscape visit settles.
    mockInsets = LANDSCAPE
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)

    // Rotate back: the window and the frame flip with the relayout while the
    // live delivery still carries the landscape values. Their repeat must not
    // overwrite the portrait slot.
    mockDimensions = PORTRAIT_DIMENSIONS
    mockFrame = PORTRAIT_FRAME
    await rerender(undefined)

    expect(getInsetsForOrientation(PORTRAIT_DIMENSIONS.width, PORTRAIT_DIMENSIONS.height)).toEqual(
      PORTRAIT,
    )
    expect(result.current).toEqual(PORTRAIT)
  })

  test('a trusted native record re-renders the consumer immediately inside the storm', async () => {
    const { rerender, result } = await renderHookWithProviders(() => useOrientationInsets())

    // First landscape visit settles the camera-cutout edge.
    mockInsets = LANDSCAPE
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)

    mockInsets = PORTRAIT
    mockDimensions = PORTRAIT_DIMENSIONS
    mockFrame = PORTRAIT_FRAME
    await rerender(undefined)

    // Rotate again: the live delivery still carries the portrait values, while
    // the trusted native event already reports the new landscape frame.
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    const trusted = { bottom: 0, left: 48, right: 0, top: 0 }
    await act(async () => {
      recordInsets(trusted, LANDSCAPE_DIMENSIONS.width, LANDSCAPE_DIMENSIONS.height, 'native-event')
    })
    await rerender(undefined)

    expect(result.current).toEqual(trusted)
  })

  test('the first delivery of an unvisited orientation snaps without a tween', async () => {
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockInsets = LANDSCAPE
    mockFrame = LANDSCAPE_FRAME

    const { result } = await renderHookWithProviders(() => useOrientationInsets())

    expect(result.current).toEqual(LANDSCAPE)
  })

  test('a stale delivery before the frame flips never poisons the landscape cache', async () => {
    const { rerender, result } = await renderHookWithProviders(() => useOrientationInsets())

    // First landscape visit settles the real landscape delivery.
    mockInsets = LANDSCAPE
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)

    mockInsets = PORTRAIT
    mockDimensions = PORTRAIT_DIMENSIONS
    mockFrame = PORTRAIT_FRAME
    await rerender(undefined)

    // Real rotation sequence: the window dims flip first, while the safe-area
    // delivery still carries the previous orientation's insets.
    mockDimensions = LANDSCAPE_DIMENSIONS
    await rerender(undefined)

    // The applied padding stays the cached landscape value...
    expect(result.current).toEqual(LANDSCAPE)
    // ...and the stale portrait wave did not overwrite the landscape entry.
    expect(
      getInsetsForOrientation(LANDSCAPE_DIMENSIONS.width, LANDSCAPE_DIMENSIONS.height),
    ).toEqual(LANDSCAPE)
  })

  test('a fresh landscape delivery after the stale wave updates the landscape entry', async () => {
    const { rerender, result } = await renderHookWithProviders(() => useOrientationInsets())

    mockInsets = LANDSCAPE
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)

    mockInsets = PORTRAIT
    mockDimensions = PORTRAIT_DIMENSIONS
    mockFrame = PORTRAIT_FRAME
    await rerender(undefined)

    // Stale delivery under the already-flipped window.
    mockDimensions = LANDSCAPE_DIMENSIONS
    await rerender(undefined)

    // The frame flips with the bars-hidden zero wave: the orientation flip is
    // recorded, the settled slot stays in place.
    mockInsets = ZERO
    mockFrame = LANDSCAPE_FRAME
    await rerender(undefined)
    expect(result.current).toEqual(LANDSCAPE)

    // Once the storm settles, the real delivery replaces the cached value.
    const restored = { bottom: 0, left: 48, right: 0, top: 0 }
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + INSETS_SETTLE_MS)
    mockInsets = restored
    await rerender(undefined)

    expect(result.current).toEqual(restored)
    expect(
      getInsetsForOrientation(LANDSCAPE_DIMENSIONS.width, LANDSCAPE_DIMENSIONS.height),
    ).toEqual(restored)
  })
})
