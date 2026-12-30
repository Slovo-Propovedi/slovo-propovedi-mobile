import { act, renderHook } from '@testing-library/react-native'
import { Keyboard, Platform } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import {
  keyboardBottomInsetSv,
  keyboardScrollInsetSv,
  useKeyboardBottomInsetSync,
  useKeyboardLiftStyle,
} from './keyboardInset'
import { setKeyboardLiftSuppressed } from './keyboardLiftSuppression'

type KeyboardListener = (event: { endCoordinates: { height: number } }) => void
type VisualViewportListener = (event: Event) => void

const showListeners: KeyboardListener[] = []
const hideListeners: KeyboardListener[] = []
const removeSpies: jest.Mock[] = []

const captureListeners = (event: string, listener: KeyboardListener) => {
  const target = event === 'keyboardDidShow' ? showListeners : hideListeners
  const remove = jest.fn()

  target.push(listener)
  removeSpies.push(remove)

  return { remove }
}

const emit = async (listeners: KeyboardListener[], height: number) => {
  await act(async () => {
    for (const listener of listeners) listener({ endCoordinates: { height } })
  })
}

interface MockVisualViewport {
  addEventListener: jest.Mock
  height: number
  offsetTop: number
  removeEventListener: jest.Mock
}

const createMockVisualViewport = (height: number, offsetTop = 0): MockVisualViewport => ({
  addEventListener: jest.fn(),
  height,
  offsetTop,
  removeEventListener: jest.fn(),
})

const getViewportListeners = (
  viewport: MockVisualViewport,
  event: string,
): VisualViewportListener[] =>
  viewport.addEventListener.mock.calls
    .filter(([name]) => name === event)
    .map(([, listener]) => listener as VisualViewportListener)

const emitViewport = async (viewport: MockVisualViewport, event: string) => {
  await act(async () => {
    for (const listener of getViewportListeners(viewport, event)) listener(new Event(event))
  })
}

const setMockVisualViewport = (viewport: MockVisualViewport | undefined) => {
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: viewport,
    writable: true,
  })
}

describe('useKeyboardBottomInsetSync', () => {
  beforeEach(() => {
    keyboardBottomInsetSv.value = 0
    keyboardScrollInsetSv.value = 0
    showListeners.length = 0
    hideListeners.length = 0
    removeSpies.length = 0
    jest
      .spyOn(Keyboard, 'addListener')
      .mockImplementation(captureListeners as unknown as typeof Keyboard.addListener)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('tracks the keyboard height as scroll padding on show and resets it on hide', async () => {
    await renderHook(() => useKeyboardBottomInsetSync())

    await emit(showListeners, 320)

    expect(keyboardScrollInsetSv.value).toBe(320)
    expect(keyboardBottomInsetSv.value).toBe(0)

    await emit(hideListeners, 0)

    expect(keyboardScrollInsetSv.value).toBe(0)
  })

  test('keeps the last valid height when an event carries an invalid height', async () => {
    await renderHook(() => useKeyboardBottomInsetSync())

    await emit(showListeners, 240)
    await emit(showListeners, Number.NaN)
    await emit(showListeners, -10)

    expect(keyboardScrollInsetSv.value).toBe(240)
  })

  test('removes both keyboard subscriptions on unmount', async () => {
    const { unmount } = await renderHook(() => useKeyboardBottomInsetSync())

    await act(async () => unmount())

    expect(removeSpies).toHaveLength(2)
    for (const remove of removeSpies) expect(remove).toHaveBeenCalled()
  })

  test('keeps the floating chrome parked when the native keyboard opens', async () => {
    await renderHook(() => useKeyboardBottomInsetSync())

    await emit(showListeners, 320)

    // The height still sizes the scroll padding (KeyboardInsetPadding), but the
    // bottom chrome (tab bar, mini pill) must not ride the IME: it stays at the
    // bottom under the keyboard, as on a non-resizing (pan) window.
    const { result } = await renderHook(() => useKeyboardLiftStyle())

    expect(keyboardScrollInsetSv.value).toBe(320)
    expect(keyboardBottomInsetSv.value).toBe(0)
    expect(result.current).toMatchObject({ transform: [{ translateY: 0 }] })
  })

  test('does not subscribe to native keyboard on web without visualViewport', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    setMockVisualViewport(undefined)

    await renderHook(() => useKeyboardBottomInsetSync())

    expect(Keyboard.addListener).not.toHaveBeenCalled()
  })
})

describe('useKeyboardBottomInsetSync on web', () => {
  let viewport: MockVisualViewport
  const originalInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight')

  beforeEach(() => {
    keyboardBottomInsetSv.value = 0
    keyboardScrollInsetSv.value = 0
    jest.replaceProperty(Platform, 'OS', 'web')
    viewport = createMockVisualViewport(800, 0)
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800, writable: true })
    if (typeof window.addEventListener !== 'function')
      Object.defineProperty(window, 'addEventListener', {
        configurable: true,
        value: jest.fn(),
        writable: true,
      })

    if (typeof window.removeEventListener !== 'function')
      Object.defineProperty(window, 'removeEventListener', {
        configurable: true,
        value: jest.fn(),
        writable: true,
      })

    jest.spyOn(window, 'addEventListener').mockImplementation(jest.fn())
    jest.spyOn(window, 'removeEventListener').mockImplementation(jest.fn())
    setMockVisualViewport(viewport)
  })

  afterEach(() => {
    delete (window as { visualViewport?: unknown }).visualViewport
    if (originalInnerHeight) Object.defineProperty(window, 'innerHeight', originalInnerHeight)
    else Reflect.deleteProperty(window, 'innerHeight')
    jest.restoreAllMocks()
  })

  test('syncs the toolbar band from visualViewport and clamps phantom bands', async () => {
    await renderHook(() => useKeyboardBottomInsetSync())

    expect(keyboardBottomInsetSv.value).toBe(0)
    expect(keyboardScrollInsetSv.value).toBe(0)

    viewport.height = 720
    await emitViewport(viewport, 'resize')
    expect(keyboardBottomInsetSv.value).toBe(80)
    expect(keyboardScrollInsetSv.value).toBe(80)

    // WebKit on iOS can leave the ~34px home-indicator band out of
    // visualViewport.height: that permanent band is a phantom, not a toolbar.
    viewport.height = 766
    await emitViewport(viewport, 'resize')
    expect(keyboardBottomInsetSv.value).toBe(0)
    expect(keyboardScrollInsetSv.value).toBe(0)

    // 39px is still below the lift threshold.
    viewport.height = 761
    await emitViewport(viewport, 'resize')
    expect(keyboardBottomInsetSv.value).toBe(0)

    // Exactly at the threshold the band is real and lifts.
    viewport.height = 760
    await emitViewport(viewport, 'resize')
    expect(keyboardBottomInsetSv.value).toBe(40)
    expect(keyboardScrollInsetSv.value).toBe(40)
  })

  test('handles keyboard case where visualViewport shrinks while innerHeight stays', async () => {
    viewport.height = 400
    await renderHook(() => useKeyboardBottomInsetSync())

    expect(keyboardBottomInsetSv.value).toBe(400)
    expect(keyboardScrollInsetSv.value).toBe(400)
  })

  test('removes visualViewport listeners on unmount', async () => {
    const { unmount } = await renderHook(() => useKeyboardBottomInsetSync())

    await act(async () => unmount())

    expect(viewport.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(viewport.removeEventListener).toHaveBeenCalledWith('scroll', expect.any(Function))
    expect(window.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
  })

  test('does not throw on unmount when window.removeEventListener is missing', async () => {
    const removeEventListenerDescriptor = Object.getOwnPropertyDescriptor(
      window,
      'removeEventListener',
    )

    Object.defineProperty(window, 'removeEventListener', {
      configurable: true,
      value: undefined,
      writable: true,
    })

    try {
      const { unmount } = await renderHook(() => useKeyboardBottomInsetSync())

      await expect(act(async () => unmount())).resolves.toBeUndefined()
    } finally {
      if (removeEventListenerDescriptor)
        Object.defineProperty(window, 'removeEventListener', removeEventListenerDescriptor)
    }
  })
})

describe('useKeyboardLiftStyle', () => {
  beforeEach(() => {
    keyboardBottomInsetSv.value = 0
    keyboardScrollInsetSv.value = 0
    setKeyboardLiftSuppressed(false)
  })

  test('lifts by the web chrome band alone when no chrome shift is passed', async () => {
    keyboardBottomInsetSv.value = 240

    const { result } = await renderHook(() => useKeyboardLiftStyle())

    expect(result.current).toMatchObject({ transform: [{ translateY: -240 }] })
  })

  test('composes the chrome shift into the keyboard lift transform', async () => {
    keyboardBottomInsetSv.value = 240
    const chromeShift = makeMutable(40)

    const { result } = await renderHook(() => useKeyboardLiftStyle(chromeShift))

    expect(result.current).toMatchObject({ transform: [{ translateY: -200 }] })
  })

  test('keeps the chrome under the keyboard while the lift is suppressed', async () => {
    keyboardBottomInsetSv.value = 240
    setKeyboardLiftSuppressed(true)

    const { result } = await renderHook(() => useKeyboardLiftStyle())

    expect(result.current).toMatchObject({ transform: [{ translateY: 0 }] })
  })

  test('restores the lift when suppression clears', async () => {
    keyboardBottomInsetSv.value = 240
    setKeyboardLiftSuppressed(true)

    const { rerender, result } = await renderHook(() => useKeyboardLiftStyle())

    expect(result.current).toMatchObject({ transform: [{ translateY: 0 }] })

    setKeyboardLiftSuppressed(false)
    await rerender(undefined)

    expect(result.current).toMatchObject({ transform: [{ translateY: -240 }] })
  })
})
