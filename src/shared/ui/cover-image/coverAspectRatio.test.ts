import { getCoverAspectRatio, resolvePlaceholderAspectRatio } from './coverAspectRatio'

describe('getCoverAspectRatio', () => {
  test('derives a landscape ratio from the server dimensions', () => {
    expect(getCoverAspectRatio(1024, 768)).toBeCloseTo(4 / 3)
  })

  test('derives a portrait ratio from EXIF-swapped dimensions', () => {
    // A portrait photo stored sideways as 4032×3024 is reported as 3024×4032
    // after the server applies EXIF orientation; the placeholder must stay tall.
    expect(getCoverAspectRatio(3024, 4032)).toBeCloseTo(3 / 4)
  })

  test('returns null while a dimension is missing or invalid', () => {
    expect(getCoverAspectRatio(null, 768)).toBeNull()
    expect(getCoverAspectRatio(1024, undefined)).toBeNull()
    expect(getCoverAspectRatio(0, 768)).toBeNull()
    expect(getCoverAspectRatio(1024, -1)).toBeNull()
    expect(getCoverAspectRatio(Number.NaN, 768)).toBeNull()
  })
})

describe('resolvePlaceholderAspectRatio', () => {
  test('prefers the original dimensions over explicit and measured sources', () => {
    expect(resolvePlaceholderAspectRatio(4 / 3, 1, 3 / 2)).toBeCloseTo(4 / 3)
  })

  test('falls back to the explicit prop when dimensions are unknown', () => {
    expect(resolvePlaceholderAspectRatio(null, 1, 3 / 2)).toBe(1)
  })

  test('falls back to the measured container when dimensions and prop are unknown', () => {
    expect(resolvePlaceholderAspectRatio(null, undefined, 3 / 2)).toBe(3 / 2)
  })

  test('returns null when no aspect source is known', () => {
    expect(resolvePlaceholderAspectRatio(null, null, null)).toBeNull()
  })
})
