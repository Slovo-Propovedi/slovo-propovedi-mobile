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
})
