import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import { resetInsetsCacheForTests } from './insetsCache'
import { useOrientationInsets } from './useOrientationInsets'

let mockInsets = { bottom: 0, left: 0, right: 0, top: 24 }
let mockDimensions = { fontScale: 1, height: 844, width: 390 }

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    initialWindowMetrics: null,
    useSafeAreaInsets: () => mockInsets,
  }
})

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockDimensions,
}))

const PORTRAIT_DIMENSIONS = { fontScale: 1, height: 844, width: 390 }
const LANDSCAPE_DIMENSIONS = { fontScale: 1, height: 390, width: 844 }
const PORTRAIT = { bottom: 0, left: 0, right: 0, top: 24 }
const LANDSCAPE = { bottom: 0, left: 44, right: 0, top: 0 }
const ZERO = { bottom: 0, left: 0, right: 0, top: 0 }

describe('useOrientationInsets', () => {
  beforeEach(() => {
    resetInsetsCacheForTests()
    mockInsets = PORTRAIT
    mockDimensions = PORTRAIT_DIMENSIONS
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
    await rerender(undefined)
    expect(result.current.left).toBe(44)

    // Back to portrait, then landscape again with the bars-hidden zero wave.
    mockInsets = PORTRAIT
    mockDimensions = PORTRAIT_DIMENSIONS
    await rerender(undefined)

    mockInsets = ZERO
    mockDimensions = LANDSCAPE_DIMENSIONS
    await rerender(undefined)

    // The cached landscape value holds: the cutout padding never drops to zero.
    expect(result.current).toEqual(LANDSCAPE)
  })

  test('the restored wave replaces the cached value with the settled delivery', async () => {
    const { rerender, result } = await renderHookWithProviders(() => useOrientationInsets())

    mockInsets = LANDSCAPE
    mockDimensions = LANDSCAPE_DIMENSIONS
    await rerender(undefined)

    mockInsets = ZERO
    await rerender(undefined)
    expect(result.current.left).toBe(44)

    mockInsets = { bottom: 0, left: 0, right: 48, top: 0 }
    await rerender(undefined)

    expect(result.current).toEqual({ bottom: 0, left: 0, right: 48, top: 0 })
  })

  test('the first delivery of an unvisited orientation snaps without a tween', async () => {
    mockDimensions = LANDSCAPE_DIMENSIONS
    mockInsets = LANDSCAPE

    const { result } = await renderHookWithProviders(() => useOrientationInsets())

    expect(result.current).toEqual(LANDSCAPE)
  })
})
