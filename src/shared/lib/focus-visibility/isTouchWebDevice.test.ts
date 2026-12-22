import { Platform } from 'react-native'
import { isTouchWebDevice } from './isTouchWebDevice'

const originalNavigator = globalThis.navigator
const originalWindow = globalThis.window

const setNavigatorTouchPoints = (maxTouchPoints: number) => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints },
  })
}

const setCoarsePointerMatch = (matches: boolean) => {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { matchMedia: () => ({ matches }) },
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

  test('is touch when the primary pointer is coarse', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(0)
    setCoarsePointerMatch(true)

    expect(isTouchWebDevice()).toBe(true)
  })

  test('is touch when the device exposes touch points', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(5)
    setCoarsePointerMatch(false)

    expect(isTouchWebDevice()).toBe(true)
  })

  test('is not touch on desktop web with a fine pointer', () => {
    Platform.OS = 'web'
    setNavigatorTouchPoints(0)
    setCoarsePointerMatch(false)

    expect(isTouchWebDevice()).toBe(false)
  })

  test('is not touch outside web even with touch points', () => {
    Platform.OS = 'android'
    setNavigatorTouchPoints(5)
    setCoarsePointerMatch(true)

    expect(isTouchWebDevice()).toBe(false)
  })

  test('stays false without window or navigator', () => {
    Platform.OS = 'web'
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: undefined })
    Object.defineProperty(globalThis, 'window', { configurable: true, value: undefined })

    expect(isTouchWebDevice()).toBe(false)
  })
})
