import fallbackArtwork from '../../assets/fallback-artwork.png'
import { BRAND_COLOR, BRAND_IMAGE_SOURCE, BRAND_PLACEHOLDER_BLURHASH } from './brand'
import { COLORS } from './ui/theme'

describe('brand constants', () => {
  test('the static brand color matches the theme default', () => {
    expect(BRAND_COLOR).toBe('#f16031')
    expect(COLORS.primary).toBe(BRAND_COLOR)
  })

  test('the brand image is the fallback artwork asset', () => {
    expect(BRAND_IMAGE_SOURCE).toBe(fallbackArtwork)
  })

  test('the placeholder blurhash is the 3x2 encoding of the fallback artwork', () => {
    expect(BRAND_PLACEHOLDER_BLURHASH).toBe('B3QqjgJT|@w^smJT')
  })
})
