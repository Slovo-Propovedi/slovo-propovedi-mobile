import { COLORS } from 'shared/ui/theme'
import { decideStripDominant, STRIP_SEGMENT_COUNT } from './brandStripDecision'

const BRAND = COLORS.primary
const DARK = '#101010'

describe('decideStripDominant', () => {
  test('splits the strip into three segments', () => {
    expect(STRIP_SEGMENT_COUNT).toBe(3)
  })

  test('keeps brand when the mark fills the majority of the strip', () => {
    expect(decideStripDominant([BRAND, BRAND, DARK])).toBe(BRAND)
    expect(decideStripDominant([BRAND, DARK, BRAND])).toBe(BRAND)
    expect(decideStripDominant([BRAND, BRAND, BRAND])).toBe(BRAND)
  })

  test('matches the brand case-insensitively', () => {
    expect(decideStripDominant([BRAND.toUpperCase(), BRAND.toUpperCase(), DARK])).toBe(BRAND)
  })

  test('drops a minority brand mark to the non-brand majority', () => {
    expect(decideStripDominant([DARK, DARK, BRAND])).toBe(DARK)
    expect(decideStripDominant([BRAND, DARK, DARK])).toBe(DARK)
  })

  test('picks the most frequent non-brand color across the segments', () => {
    expect(decideStripDominant(['#aa0000', '#aa0000', '#00aa00'])).toBe('#aa0000')
    expect(decideStripDominant(['#00aa00', '#aa0000', '#aa0000'])).toBe('#aa0000')
  })

  test('breaks a full tie at the center segment', () => {
    expect(decideStripDominant(['#111111', '#222222', '#333333'])).toBe('#222222')
  })

  test('breaks a tie at the first non-brand segment when the center is the brand mark', () => {
    expect(decideStripDominant(['#111111', BRAND, '#333333'])).toBe('#111111')
  })

  test('fails fast without segments', () => {
    expect(() => decideStripDominant([])).toThrow('at least one segment')
  })
})
