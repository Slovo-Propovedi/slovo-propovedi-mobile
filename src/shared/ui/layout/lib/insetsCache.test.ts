import AsyncStorage from '@react-native-async-storage/async-storage'
import { mockConsole } from '../../../mocks/console'
import {
  getInsetsForOrientation,
  hydrateInsetsCache,
  INSETS_CACHE_KEY,
  recordInsets,
  resetInsetsCacheForTests,
} from './insetsCache'

// The native window snapshot at process start: the app boots in portrait.
jest.mock('react-native-safe-area-context', () => ({
  initialWindowMetrics: {
    frame: { height: 844, width: 390, x: 0, y: 0 },
    insets: { bottom: 34, left: 0, right: 0, top: 47 },
  },
}))

const BOOT_INSETS = { bottom: 34, left: 0, right: 0, top: 47 }
const PORTRAIT_SIZE = { height: 844, width: 390 }
const LANDSCAPE_SIZE = { height: 390, width: 844 }
const LANDSCAPE = { bottom: 0, left: 44, right: 0, top: 0 }
const ZERO = { bottom: 0, left: 0, right: 0, top: 0 }

const storedInsets = async (): Promise<unknown> => {
  const raw = await AsyncStorage.getItem(INSETS_CACHE_KEY)

  return raw === null ? null : JSON.parse(raw)
}

describe('insetsCache', () => {
  beforeEach(async () => {
    resetInsetsCacheForTests()
    await AsyncStorage.clear()
    jest.clearAllMocks()
  })

  test('seeds the boot orientation synchronously from the window snapshot', () => {
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(BOOT_INSETS)
    // The other orientation is unknown until it is visited or hydrated.
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toBeNull()
  })

  test('a reload seeds from the native snapshot again', () => {
    jest.isolateModules(() => {
      const freshCache = jest.requireActual<{
        getInsetsForOrientation: (width: number, height: number) => unknown
      }>('./insetsCache')

      expect(freshCache.getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(
        BOOT_INSETS,
      )
    })
  })

  test('records the settled insets per orientation', () => {
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(LANDSCAPE)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(BOOT_INSETS)
  })

  test('a new non-zero delivery replaces the recorded value', () => {
    const restored = { ...LANDSCAPE, left: 0, right: 48 }

    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)
    recordInsets(restored, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(restored)
  })

  test('the bars-hidden zero wave never replaces a non-zero entry', () => {
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)
    recordInsets(ZERO, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(LANDSCAPE)
  })

  test('a delivery without a frame has no orientation and is ignored', () => {
    recordInsets(LANDSCAPE, 0, 0)

    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toBeNull()
  })

  test('persists the cache best-effort on a real delivery', async () => {
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(await storedInsets()).toMatchObject({ landscape: LANDSCAPE })
  })

  test('hydrates an unvisited orientation from storage', async () => {
    const stored = { ...LANDSCAPE, left: 40, right: 4 }
    await AsyncStorage.setItem(
      INSETS_CACHE_KEY,
      JSON.stringify({ landscape: stored, portrait: BOOT_INSETS }),
    )

    await hydrateInsetsCache()

    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(stored)
  })

  test('a live delivery recorded before hydration wins over storage', async () => {
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)
    await AsyncStorage.setItem(
      INSETS_CACHE_KEY,
      JSON.stringify({ landscape: { ...LANDSCAPE, left: 2 }, portrait: BOOT_INSETS }),
    )

    await hydrateInsetsCache()

    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(LANDSCAPE)
  })

  test('ignores malformed storage instead of throwing', async () => {
    mockConsole('warn')
    await AsyncStorage.setItem(INSETS_CACHE_KEY, 'not-json')

    await expect(hydrateInsetsCache()).resolves.toBeUndefined()
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toBeNull()
  })

  test('a storage failure never throws', async () => {
    mockConsole('warn')
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk full'))

    await expect(hydrateInsetsCache()).resolves.toBeUndefined()
  })
})
