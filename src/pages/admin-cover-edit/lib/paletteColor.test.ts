import { brightnessFromOffset, hexToHsv, hsvToHex, hueSaturationFromPoint } from './paletteColor'

const PRECISION = 5

describe('hsvToHex', () => {
  test.each([
    [{ hue: 0, saturation: 1, value: 1 }, '#ff0000'],
    [{ hue: 120, saturation: 1, value: 1 }, '#00ff00'],
    [{ hue: 240, saturation: 1, value: 1 }, '#0000ff'],
    [{ hue: 0, saturation: 0, value: 1 }, '#ffffff'],
    [{ hue: 0, saturation: 0, value: 0 }, '#000000'],
  ])('converts %p to %p', (hsv, expected) => {
    expect(hsvToHex(hsv)).toBe(expected)
  })

  test('round-trips the brand color within one channel step', () => {
    const hsv = hexToHsv('#f16031')

    expect(hsvToHex(hsv)).toBe('#f16031')
  })
})

describe('hexToHsv', () => {
  test('reports hue, saturation and value', () => {
    const hsv = hexToHsv('#00ff00')

    expect(hsv.hue).toBeCloseTo(120, PRECISION)
    expect(hsv.saturation).toBe(1)
    expect(hsv.value).toBe(1)
  })

  test('falls back to black for invalid input', () => {
    expect(hexToHsv('nope')).toEqual({ hue: 0, saturation: 0, value: 0 })
  })
})

describe('hueSaturationFromPoint', () => {
  test('maps the rim and center of the wheel', () => {
    const size = 200

    expect(hueSaturationFromPoint(200, 100, size)).toEqual({ hue: 0, saturation: 1 })
    expect(hueSaturationFromPoint(100, 0, size).hue).toBeCloseTo(270, PRECISION)
    expect(hueSaturationFromPoint(100, 100, size)).toEqual({ hue: 0, saturation: 0 })
  })
})

describe('brightnessFromOffset', () => {
  test('clamps the track offset', () => {
    expect(brightnessFromOffset(50, 100)).toBe(0.5)
    expect(brightnessFromOffset(-10, 100)).toBe(0)
    expect(brightnessFromOffset(200, 100)).toBe(1)
    expect(brightnessFromOffset(10, 0)).toBe(0)
  })
})
