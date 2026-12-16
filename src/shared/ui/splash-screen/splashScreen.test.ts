import { getSplashBackgroundColor } from './splashScreen'

describe('getSplashBackgroundColor', () => {
  test('mirrors the light native splash brand orange', () => {
    expect(getSplashBackgroundColor('light')).toBe('#f16031')
    expect(getSplashBackgroundColor(null)).toBe('#f16031')
  })

  test('mirrors the dark native splash black', () => {
    expect(getSplashBackgroundColor('dark')).toBe('#000000')
  })
})
