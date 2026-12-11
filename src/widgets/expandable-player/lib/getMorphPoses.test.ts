import {
  getListEnterPose,
  getMorphArtworkGeometry,
  getTrackInfoExitPose,
  LIST_ENTER_OFFSET,
  MORPH_ARTWORK_END,
} from './getMorphPoses'

const COVER = { left: 40, size: 320, top: 140 }
const LIST = { left: 16, size: 64, top: 80 }
const TRACK_TRAVEL = 200

describe('getMorphArtworkGeometry', () => {
  test('sits on the cover slot before the morph starts', () => {
    expect(getMorphArtworkGeometry(COVER, LIST, 0)).toEqual(COVER)
  })

  test('interpolates the square towards the compact slot over the artwork window', () => {
    expect(getMorphArtworkGeometry(COVER, LIST, MORPH_ARTWORK_END / 2)).toEqual({
      left: 28,
      size: 192,
      top: 110,
    })
  })

  test('reaches the compact slot at the end of the artwork window', () => {
    expect(getMorphArtworkGeometry(COVER, LIST, MORPH_ARTWORK_END)).toEqual(LIST)
  })

  test('clamps outside the window instead of overshooting', () => {
    expect(getMorphArtworkGeometry(COVER, LIST, -0.5)).toEqual(COVER)
    expect(getMorphArtworkGeometry(COVER, LIST, 1)).toEqual(LIST)
  })
})

describe('getTrackInfoExitPose', () => {
  test('starts opaque and in place', () => {
    expect(getTrackInfoExitPose(0, TRACK_TRAVEL)).toEqual({ opacity: 1, translateY: 0 })
  })

  test('travels up with the artwork while it is still fully opaque', () => {
    expect(getTrackInfoExitPose(0.35, TRACK_TRAVEL)).toEqual({
      opacity: 1,
      translateY: -TRACK_TRAVEL / 2,
    })
  })

  test('starts fading only after the fade window opens', () => {
    expect(getTrackInfoExitPose(0.55, TRACK_TRAVEL).opacity).toBe(1)
    expect(getTrackInfoExitPose(0.625, TRACK_TRAVEL).opacity).toBeCloseTo(0.5, 5)
  })

  test('is fully gone when the artwork reaches the compact slot', () => {
    expect(getTrackInfoExitPose(MORPH_ARTWORK_END, TRACK_TRAVEL)).toEqual({
      opacity: 0,
      translateY: -TRACK_TRAVEL,
    })
    expect(getTrackInfoExitPose(1, TRACK_TRAVEL)).toEqual({
      opacity: 0,
      translateY: -TRACK_TRAVEL,
    })
  })

  test('drops the upward travel when reduced motion is on', () => {
    expect(getTrackInfoExitPose(0.35, TRACK_TRAVEL, true)).toEqual({ opacity: 1, translateY: 0 })
  })
})

describe('getListEnterPose', () => {
  test('stays invisible below its final position before the enter window', () => {
    expect(getListEnterPose(0)).toEqual({ opacity: 0, translateY: LIST_ENTER_OFFSET })
    expect(getListEnterPose(0.7)).toEqual({ opacity: 0, translateY: LIST_ENTER_OFFSET })
  })

  test('slides up and fades in with the same offset as the header and the list', () => {
    expect(getListEnterPose(0.85)).toEqual({ opacity: 0.5, translateY: LIST_ENTER_OFFSET / 2 })
  })

  test('lands opaque at its final position', () => {
    expect(getListEnterPose(1)).toEqual({ opacity: 1, translateY: 0 })
    expect(getListEnterPose(1.2)).toEqual({ opacity: 1, translateY: 0 })
  })

  test('keeps the fade but drops the slide when reduced motion is on', () => {
    expect(getListEnterPose(0.85, true)).toEqual({ opacity: 0.5, translateY: 0 })
  })
})
