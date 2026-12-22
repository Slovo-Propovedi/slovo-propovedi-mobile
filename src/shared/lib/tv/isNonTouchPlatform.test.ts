import { Platform } from 'react-native'
import { isNonTouchPlatform } from './isNonTouchPlatform'

const originalNavigator = globalThis.navigator
const originalWindow = globalThis.window

const setWebPointer = ({
  fine,
  hover,
  maxTouchPoints,
}: {
  fine: boolean
  hover: boolean
  maxTouchPoints: number
}) => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints },
  })
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      matchMedia: (query: string) => ({
        matches: query === '(pointer: fine)' ? fine : query === '(hover: hover)' ? hover : false,
      }),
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
    setWebPointer({ fine: true, hover: true, maxTouchPoints: 0 })

    expect(isNonTouchPlatform()).toBe(true)
  })

  test('is true on a desktop with a touchscreen (fine pointer + touch points)', () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    setWebPointer({ fine: true, hover: true, maxTouchPoints: 5 })

    expect(isNonTouchPlatform()).toBe(true)
  })

  test('is true when only hover is available', () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    setWebPointer({ fine: false, hover: true, maxTouchPoints: 5 })

    expect(isNonTouchPlatform()).toBe(true)
  })

  test('is false on a touch phone or tablet browser', () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    setWebPointer({ fine: false, hover: false, maxTouchPoints: 5 })

    expect(isNonTouchPlatform()).toBe(false)
  })

  test('is false on an emulated mobile browser reporting no desktop pointer', () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    setWebPointer({ fine: false, hover: false, maxTouchPoints: 0 })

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
