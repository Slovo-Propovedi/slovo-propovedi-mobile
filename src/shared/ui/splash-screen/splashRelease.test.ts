import { decideSplashRelease } from './splashRelease'

const READY_INPUT = {
  isCapElapsed: false,
  isContentReady: true,
  isGatedRoute: true,
  isThemeHydrated: true,
}

describe('decideSplashRelease', () => {
  test('does not release the gated start screen before its content is ready', () => {
    expect(decideSplashRelease({ ...READY_INPUT, isContentReady: false })).toBeNull()
  })

  test('does not release any route before the theme is hydrated', () => {
    expect(decideSplashRelease({ ...READY_INPUT, isThemeHydrated: false })).toBeNull()
    expect(
      decideSplashRelease({ ...READY_INPUT, isGatedRoute: false, isThemeHydrated: false }),
    ).toBeNull()
  })

  test('releases the gated start screen only when content and theme are ready', () => {
    expect(decideSplashRelease(READY_INPUT)).toBe('ready')
  })

  test('releases a route without a gate once the theme is hydrated', () => {
    expect(
      decideSplashRelease({ ...READY_INPUT, isContentReady: false, isGatedRoute: false }),
    ).toBe('ungated-route')
  })

  test('never releases early: null while content waits and the cap has not elapsed', () => {
    expect(
      decideSplashRelease({ ...READY_INPUT, isCapElapsed: false, isContentReady: false }),
    ).toBeNull()
  })

  test('releases by cap when the safety ceiling elapses before ready', () => {
    expect(
      decideSplashRelease({
        ...READY_INPUT,
        isCapElapsed: true,
        isContentReady: false,
        isThemeHydrated: false,
      }),
    ).toBe('cap')
  })
})
