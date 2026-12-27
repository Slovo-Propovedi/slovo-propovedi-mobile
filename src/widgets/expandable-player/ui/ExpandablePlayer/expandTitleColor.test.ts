import { getBackdropCrossfadeOpacity } from '../../lib/getBackdropCrossfadeOpacity'
import {
  getTitleColorProgress,
  TITLE_COLOR_FLIP_END,
  TITLE_COLOR_FLIP_SPAN,
  TITLE_COLOR_FLIP_START,
} from './expandTitleColor'

describe('title color band', () => {
  test('is a short sharp window anchored where the backdrop crosses its midpoint', () => {
    expect(TITLE_COLOR_FLIP_SPAN).toBeLessThanOrEqual(0.1)
    expect(getBackdropCrossfadeOpacity(TITLE_COLOR_FLIP_END)).toBeCloseTo(0.5, 10)
    expect(TITLE_COLOR_FLIP_START).toBeCloseTo(TITLE_COLOR_FLIP_END - TITLE_COLOR_FLIP_SPAN, 10)
  })

  test('keeps the text dark before the band and white from the backdrop midpoint on', () => {
    expect(getTitleColorProgress(0)).toBe(0)
    expect(getTitleColorProgress(TITLE_COLOR_FLIP_START)).toBe(0)
    // At the backdrop's own mid blend the title already reached the white end:
    // no mid-gray text sitting on the mid-gray backdrop.
    expect(getTitleColorProgress(TITLE_COLOR_FLIP_END)).toBe(1)
    expect(getTitleColorProgress(0.5)).toBe(1)
    expect(getTitleColorProgress(1)).toBe(1)
  })

  test('only transitions inside the narrow band', () => {
    const midBand = (TITLE_COLOR_FLIP_START + TITLE_COLOR_FLIP_END) / 2

    expect(getTitleColorProgress(midBand)).toBeCloseTo(0.5, 10)
    expect(getTitleColorProgress(TITLE_COLOR_FLIP_START - 0.01)).toBe(0)
    expect(getTitleColorProgress(TITLE_COLOR_FLIP_END + 0.01)).toBe(1)
  })
})
