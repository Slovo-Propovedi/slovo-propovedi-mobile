import { Platform } from 'react-native'
import { canSuggestApk, isAndroidUserAgent, isTvUserAgent, resolveApkTarget } from './platform'

const ANDROID_PHONE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
const ANDROID_TV_UA =
  'Mozilla/5.0 (Linux; Android 9; AFTM3 Build/PS7233) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0.0.0 Safari/537.36'
const DESKTOP_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'

describe('apk-suggest platform detection', () => {
  test('detects Android user agents only', () => {
    expect(isAndroidUserAgent(ANDROID_PHONE_UA)).toBe(true)
    expect(isAndroidUserAgent(ANDROID_TV_UA)).toBe(true)
    expect(isAndroidUserAgent(DESKTOP_UA)).toBe(false)
    expect(isAndroidUserAgent(IOS_UA)).toBe(false)
  })

  test('detects Android TV only after the Android check', () => {
    expect(isTvUserAgent(ANDROID_TV_UA)).toBe(true)
    expect(isTvUserAgent(ANDROID_PHONE_UA)).toBe(false)
    expect(isTvUserAgent(DESKTOP_UA)).toBe(false)
    expect(isTvUserAgent(IOS_UA)).toBe(false)
  })

  test('resolves the artifact target from the user agent', () => {
    expect(resolveApkTarget(ANDROID_TV_UA)).toBe('tv')
    expect(resolveApkTarget(ANDROID_PHONE_UA)).toBe('phone')
    expect(resolveApkTarget(DESKTOP_UA)).toBe('phone')
  })

  test('resolves the TV artifact when isTVPlatform reports a TV platform', () => {
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    try {
      expect(resolveApkTarget(ANDROID_PHONE_UA)).toBe('tv')
    } finally {
      isTvSpy.mockRestore()
    }
  })

  test('suggests the APK only on web with an Android user agent', () => {
    expect(canSuggestApk('web', ANDROID_PHONE_UA)).toBe(true)
    expect(canSuggestApk('web', ANDROID_TV_UA)).toBe(true)
    expect(canSuggestApk('web', DESKTOP_UA)).toBe(false)
    expect(canSuggestApk('web', IOS_UA)).toBe(false)
    expect(canSuggestApk('android', ANDROID_PHONE_UA)).toBe(false)
    expect(canSuggestApk('ios', IOS_UA)).toBe(false)
  })
})
