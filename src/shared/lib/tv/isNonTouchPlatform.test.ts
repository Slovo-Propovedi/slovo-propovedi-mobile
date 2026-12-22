import { Platform } from 'react-native'
import { isNonTouchPlatform } from './isNonTouchPlatform'

const originalNavigator = globalThis.navigator
const originalWindow = globalThis.window

const setWebPointer = ({ coarse, maxTouchPoints }: { coarse: boolean; maxTouchPoints: number }) => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints },
  })
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      matchMedia: (query: string) => ({ matches: coarse && query === '(pointer: coarse)' }),
    },
    writable: true,
  })
}

describe('isNonTouchPlatform', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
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

  test('is true on desktop web with a fine pointer', () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    setWebPointer({ coarse: false, maxTouchPoints: 0 })

    expect(isNonTouchPlatform()).toBe(true)
  })

  test('is false on a touch web device', () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    setWebPointer({ coarse: false, maxTouchPoints: 5 })

    expect(isNonTouchPlatform()).toBe(false)
  })

  test('is true on Android TV', () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    isTvSpy.mockReturnValue(true)

    expect(isNonTouchPlatform()).toBe(true)
  })

  test('is false on an Android phone or tablet', () => {
    jest.replaceProperty(Platform, 'OS', 'android')

    expect(isNonTouchPlatform()).toBe(false)
  })

  test('is false on iOS', () => {
    jest.replaceProperty(Platform, 'OS', 'ios')

    expect(isNonTouchPlatform()).toBe(false)
  })
})
