import AsyncStorage from '@react-native-async-storage/async-storage'
import { mockConsole } from '../../../mocks/console'
import {
  getInsetsForOrientation,
  hydrateInsetsCache,
  recordInsets,
  resetInsetsCacheForTests,
} from './insetsCache'
import { getLatestWindowFrame, recordFrameOnly } from './insetsCacheFrame'
import { subscribeToInsetsCache } from './insetsCacheListeners'
import { INSETS_CACHE_KEY } from './insetsCachePersistence'
import { INSETS_SETTLE_MS } from './insetsCacheStorm'

const mockBootWindowMetrics = {
  frame: { height: 844, width: 390, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 47 },
}
let mockInitialWindowMetrics: null | typeof mockBootWindowMetrics = mockBootWindowMetrics

// The native window snapshot at process start: the app boots in portrait.
jest.mock('react-native-safe-area-context', () => ({
  get initialWindowMetrics() {
    return mockInitialWindowMetrics
  },
}))

const BOOT_INSETS = { bottom: 34, left: 0, right: 0, top: 47 }
const PORTRAIT_SIZE = { height: 844, width: 390 }
const LANDSCAPE_SIZE = { height: 390, width: 844 }
const LANDSCAPE = { bottom: 0, left: 44, right: 0, top: 0 }
const ZERO = { bottom: 0, left: 0, right: 0, top: 0 }
const NATIVE_EVENT = 'native-event'

const storedInsets = async (): Promise<unknown> => {
  const raw = await AsyncStorage.getItem(INSETS_CACHE_KEY)

  return raw === null ? null : JSON.parse(raw)
}

describe('insetsCache', () => {
  beforeEach(async () => {
    mockInitialWindowMetrics = mockBootWindowMetrics
    resetInsetsCacheForTests()
    await AsyncStorage.clear()
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('seeds the boot orientation synchronously from the window snapshot', () => {
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(BOOT_INSETS)
    // The other orientation is unknown until it is visited or hydrated.
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toBeNull()
  })

  test('exposes only the trusted native frame, not the untrusted safe-area one', () => {
    expect(getLatestWindowFrame()).toBeNull()

    recordInsets(BOOT_INSETS, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)
    expect(getLatestWindowFrame()).toBeNull()

    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height, NATIVE_EVENT)
    expect(getLatestWindowFrame()).toEqual(LANDSCAPE_SIZE)
  })

  test('a native frame change notifies even when its insets are deduped', () => {
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height, NATIVE_EVENT)
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)
    const NEXT_FRAME = { height: 400, width: 900 }

    // Same orientation and the same insets: only the frame changed.
    recordInsets(LANDSCAPE, NEXT_FRAME.width, NEXT_FRAME.height, NATIVE_EVENT)

    expect(getLatestWindowFrame()).toEqual(NEXT_FRAME)
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  test('an early frame-only record flips the frame without writing a slot', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)

    recordFrameOnly(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    // The frame flips to the target orientation; its slot is untouched (the
    // early payload carries no insets), so an unvisited orientation still
    // falls back exactly as before.
    expect(getLatestWindowFrame()).toEqual(LANDSCAPE_SIZE)
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  test('a repeated early frame record notifies nothing', () => {
    recordFrameOnly(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)

    recordFrameOnly(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(listener).not.toHaveBeenCalled()
    unsubscribe()
  })

  test('an early frame record with a non-positive size is ignored', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)

    recordFrameOnly(0, LANDSCAPE_SIZE.height)

    expect(getLatestWindowFrame()).toBeNull()
    expect(listener).not.toHaveBeenCalled()
    unsubscribe()
  })

  test('a non-finite frame is rejected at the boundary', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)

    recordFrameOnly(Number.NaN, Number.NaN)
    recordInsets(LANDSCAPE, Number.NaN, LANDSCAPE_SIZE.height, NATIVE_EVENT)

    expect(getLatestWindowFrame()).toBeNull()
    expect(listener).not.toHaveBeenCalled()
    unsubscribe()
  })

  test('the authoritative dispatch supersedes an early frame record', () => {
    recordFrameOnly(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)

    // The dispatch carries its own frame (±1 dp from the configuration-derived
    // early one) together with the insets: one notification covers both writes.
    const dispatchWidth = LANDSCAPE_SIZE.width - 1
    recordInsets(LANDSCAPE, dispatchWidth, LANDSCAPE_SIZE.height, NATIVE_EVENT)

    expect(getLatestWindowFrame()).toEqual({ height: LANDSCAPE_SIZE.height, width: dispatchWidth })
    expect(getInsetsForOrientation(dispatchWidth, LANDSCAPE_SIZE.height)).toEqual(LANDSCAPE)
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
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

  test('an all-zero window snapshot does not seed a slot', () => {
    mockInitialWindowMetrics = { frame: { height: 844, width: 390, x: 0, y: 0 }, insets: ZERO }

    jest.isolateModules(() => {
      const freshCache = jest.requireActual<{
        getInsetsForOrientation: (width: number, height: number) => unknown
      }>('./insetsCache')

      expect(
        freshCache.getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height),
      ).toBeNull()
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

  test('a stale new-slot delivery inside the rotation storm never replaces the slot', () => {
    jest.useFakeTimers()
    jest.setSystemTime(0)

    // The landscape visit has settled its camera-cutout edge.
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    // Rotate to portrait: the frame flips with the window relayout while the
    // delivery still carries the PREVIOUS orientation's insets.
    recordInsets(LANDSCAPE, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)

    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(BOOT_INSETS)
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(LANDSCAPE)

    // The settled portrait delivery lands inside the measured poison window.
    const settled = { bottom: 34, left: 0, right: 0, top: 32 }
    jest.setSystemTime(INSETS_SETTLE_MS - 1)
    recordInsets(settled, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(BOOT_INSETS)

    // After the window the settled delivery is accepted.
    jest.setSystemTime(INSETS_SETTLE_MS)
    recordInsets(settled, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(settled)
  })

  test('a delivery held during the rotation storm applies when the window elapses', () => {
    jest.useFakeTimers()
    jest.setSystemTime(0)

    // The landscape visit has settled its camera-cutout edge.
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    // Rotate to portrait: the frame flips while the delivery still carries the
    // previous orientation's insets.
    recordInsets(LANDSCAPE, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)

    // A DIFFERING delivery arrives inside the storm: it is deferred, not dropped.
    const settled = { bottom: 34, left: 0, right: 0, top: 32 }
    recordInsets(settled, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(BOOT_INSETS)

    // No further delivery arrives: the held one lands once the window elapses.
    jest.advanceTimersByTime(INSETS_SETTLE_MS - 1)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(BOOT_INSETS)

    jest.advanceTimersByTime(1)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(settled)
  })

  test('a trusted native record applies immediately inside the rotation storm', () => {
    jest.useFakeTimers()
    jest.setSystemTime(0)

    // The landscape visit has settled its camera-cutout edge.
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    // Rotate to portrait: the native event carries the new frame and the real
    // values, so it is applied at once instead of being held.
    const trusted = { bottom: 34, left: 0, right: 0, top: 32 }
    recordInsets(trusted, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height, NATIVE_EVENT)

    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(trusted)
  })

  test('a trusted native record supersedes a held untrusted delivery', () => {
    jest.useFakeTimers()
    jest.setSystemTime(0)

    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    // The stale portrait wave is held inside the storm.
    const stale = { ...LANDSCAPE }
    recordInsets(stale, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)

    // The trusted native event lands on the same orientation: it wins now and
    // the stale held delivery must not override it when the window elapses.
    const trusted = { bottom: 34, left: 0, right: 0, top: 32 }
    recordInsets(trusted, PORTRAIT_SIZE.width, PORTRAIT_SIZE.height, NATIVE_EVENT)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(trusted)

    jest.advanceTimersByTime(INSETS_SETTLE_MS)
    expect(getInsetsForOrientation(PORTRAIT_SIZE.width, PORTRAIT_SIZE.height)).toEqual(trusted)
  })

  test('a duplicate trusted record is deduplicated', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)
    const trusted = { bottom: 0, left: 44, right: 0, top: 0 }

    recordInsets(trusted, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height, NATIVE_EVENT)
    recordInsets(trusted, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height, NATIVE_EVENT)

    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  test('a safe-area repeat within sub-pixel float noise is deduplicated', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)
    // The native event carries float64 dp; safe-area-context re-delivers the
    // same physical inset rounded through float32, ~7e-7 dp apart.
    const trusted = { bottom: 28.19047619047619, left: 0, right: 0, top: 41.142857142857146 }
    const floatNoisy = {
      bottom: 28.190475463867188,
      left: 0,
      right: 0,
      top: 41.14285659790039,
    }

    recordInsets(trusted, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height, NATIVE_EVENT)
    recordInsets(floatNoisy, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(trusted)
    unsubscribe()
  })

  test('a repeat differing by a visible amount still applies', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToInsetsCache(listener)
    const trusted = { bottom: 28.19, left: 0, right: 0, top: 41.14 }
    const shifted = { ...trusted, bottom: 28.69 }

    recordInsets(trusted, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height, NATIVE_EVENT)
    recordInsets(shifted, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(listener).toHaveBeenCalledTimes(2)
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toEqual(shifted)
    unsubscribe()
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

  test('uses the v2 key and ignores the px-poisoned v1 store', async () => {
    await AsyncStorage.setItem(
      'insets_cache_v1',
      JSON.stringify({ landscape: LANDSCAPE, portrait: BOOT_INSETS }),
    )

    await hydrateInsetsCache()

    expect(INSETS_CACHE_KEY).toBe('insets_cache_v2')
    expect(getInsetsForOrientation(LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)).toBeNull()
  })

  test('persists under the v2 key only', async () => {
    recordInsets(LANDSCAPE, LANDSCAPE_SIZE.width, LANDSCAPE_SIZE.height)

    expect(await AsyncStorage.getItem('insets_cache_v2')).not.toBeNull()
    expect(await AsyncStorage.getItem('insets_cache_v1')).toBeNull()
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
