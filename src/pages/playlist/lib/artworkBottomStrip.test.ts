import { BOTTOM_STRIP_HEIGHT_PX, getBottomStripCrop } from './artworkBottomStrip'

describe('getBottomStripCrop', () => {
  test('anchors a full-width strip to the image bottom', () => {
    expect(getBottomStripCrop({ height: 100, width: 200 })).toEqual({
      height: BOTTOM_STRIP_HEIGHT_PX,
      originX: 0,
      originY: 100 - BOTTOM_STRIP_HEIGHT_PX,
      width: 200,
    })
  })

  test('clamps the strip height to images shorter than the strip', () => {
    expect(getBottomStripCrop({ height: 6, width: 120 })).toEqual({
      height: 6,
      originX: 0,
      originY: 0,
      width: 120,
    })
  })

  test('keeps the whole image when it is exactly one strip tall', () => {
    expect(getBottomStripCrop({ height: BOTTOM_STRIP_HEIGHT_PX, width: 120 })).toEqual({
      height: BOTTOM_STRIP_HEIGHT_PX,
      originX: 0,
      originY: 0,
      width: 120,
    })
  })

  test('fails fast on an empty image size', () => {
    expect(() => getBottomStripCrop({ height: 0, width: 200 })).toThrow('Invalid image size')
  })

  test('splits the bottom strip into equal vertical segments', () => {
    const image = { height: 100, width: 300 }

    expect(getBottomStripCrop(image, { count: 3, index: 0 })).toEqual({
      height: BOTTOM_STRIP_HEIGHT_PX,
      originX: 0,
      originY: 90,
      width: 100,
    })
    expect(getBottomStripCrop(image, { count: 3, index: 1 })).toEqual({
      height: BOTTOM_STRIP_HEIGHT_PX,
      originX: 100,
      originY: 90,
      width: 100,
    })
    expect(getBottomStripCrop(image, { count: 3, index: 2 })).toEqual({
      height: BOTTOM_STRIP_HEIGHT_PX,
      originX: 200,
      originY: 90,
      width: 100,
    })
  })

  test('gives an indivisible width remainder to the last segment', () => {
    const image = { height: 100, width: 301 }

    expect(getBottomStripCrop(image, { count: 3, index: 0 }).width).toBe(100)
    expect(getBottomStripCrop(image, { count: 3, index: 1 }).width).toBe(100)
    expect(getBottomStripCrop(image, { count: 3, index: 2 })).toEqual({
      height: BOTTOM_STRIP_HEIGHT_PX,
      originX: 200,
      originY: 90,
      width: 101,
    })
  })

  test('fails fast on an out-of-range segment', () => {
    expect(() => getBottomStripCrop({ height: 100, width: 300 }, { count: 3, index: 3 })).toThrow(
      'Invalid strip segment',
    )
  })

  test('fails fast when a segment rounds down to zero width', () => {
    expect(() => getBottomStripCrop({ height: 100, width: 1 }, { count: 3, index: 0 })).toThrow(
      'too narrow',
    )
  })
})
