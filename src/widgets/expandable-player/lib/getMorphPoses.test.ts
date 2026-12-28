import { getListEnterPose, LIST_ENTER_OFFSET, MORPH_ARTWORK_END } from './getMorphPoses'

describe('getListEnterPose', () => {
  test('stays invisible below its final position before the enter window', () => {
    expect(getListEnterPose(0)).toEqual({ opacity: 0, translateY: LIST_ENTER_OFFSET })
    expect(getListEnterPose(MORPH_ARTWORK_END)).toEqual({
      opacity: 0,
      translateY: LIST_ENTER_OFFSET,
    })
  })

  test('slides up and fades in with the same offset as the header and the list', () => {
    expect(getListEnterPose(MORPH_ARTWORK_END + (1 - MORPH_ARTWORK_END) / 2)).toEqual({
      opacity: 0.5,
      translateY: LIST_ENTER_OFFSET / 2,
    })
  })

  test('lands opaque at its final position', () => {
    expect(getListEnterPose(1)).toEqual({ opacity: 1, translateY: 0 })
    expect(getListEnterPose(1.2)).toEqual({ opacity: 1, translateY: 0 })
  })

  test('keeps the fade but drops the slide when reduced motion is on', () => {
    expect(getListEnterPose(MORPH_ARTWORK_END + (1 - MORPH_ARTWORK_END) / 2, true)).toEqual({
      opacity: 0.5,
      translateY: 0,
    })
  })
})
