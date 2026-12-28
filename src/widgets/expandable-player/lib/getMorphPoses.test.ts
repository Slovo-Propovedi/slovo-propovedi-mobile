import { getListEnterPose, LIST_ENTER_OFFSET, LIST_ENTER_START } from './getMorphPoses'

describe('getListEnterPose', () => {
  test('stays invisible below its final position before the enter window', () => {
    expect(getListEnterPose(0)).toEqual({ opacity: 0, translateY: LIST_ENTER_OFFSET })
    expect(getListEnterPose(LIST_ENTER_START)).toEqual({
      opacity: 0,
      translateY: LIST_ENTER_OFFSET,
    })
  })

  test('slides up and fades in with the same offset as the header and the list', () => {
    const mid = getListEnterPose(LIST_ENTER_START + (1 - LIST_ENTER_START) / 2)

    expect(mid.opacity).toBeCloseTo(0.5, 10)
    expect(mid.translateY).toBeCloseTo(LIST_ENTER_OFFSET / 2, 10)
  })

  test('is already moving while the artwork is still arriving', () => {
    const mid = getListEnterPose(0.7)

    expect(mid.opacity).toBeGreaterThan(0)
    expect(mid.translateY).toBeLessThan(LIST_ENTER_OFFSET)
  })

  test('lands opaque at its final position', () => {
    expect(getListEnterPose(1)).toEqual({ opacity: 1, translateY: 0 })
    expect(getListEnterPose(1.2)).toEqual({ opacity: 1, translateY: 0 })
  })

  test('keeps the fade but drops the slide when reduced motion is on', () => {
    expect(getListEnterPose(0.7, true)).toMatchObject({ translateY: 0 })
    expect(getListEnterPose(1, true)).toEqual({ opacity: 1, translateY: 0 })
  })
})
