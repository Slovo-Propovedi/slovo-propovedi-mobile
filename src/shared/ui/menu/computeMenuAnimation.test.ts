import { computeJelly, contentRubberBandOffset, rubberBandOffset } from './computeMenuAnimation'

describe('computeJelly', () => {
  test('stays undeformed without over-drag in either pull direction', () => {
    expect(computeJelly({ baseRadius: 22, overDrag: 0, pull: 'down' })).toEqual({
      borderRadius: 22,
      scaleX: 1,
      scaleY: 1,
    })
    expect(computeJelly({ baseRadius: 22, overDrag: -10, pull: 'up' })).toEqual({
      borderRadius: 22,
      scaleX: 1,
      scaleY: 1,
    })
  })

  test('narrows the width when pulling down and grows the height proportionally', () => {
    expect(computeJelly({ baseRadius: 22, overDrag: 30, pull: 'down' })).toEqual({
      borderRadius: 27.5,
      scaleX: 0.96,
      scaleY: 1.04,
    })
  })

  test('widens the width when pulling up and grows the height proportionally', () => {
    expect(computeJelly({ baseRadius: 22, overDrag: 30, pull: 'up' })).toEqual({
      borderRadius: 27.5,
      scaleX: 1.04,
      scaleY: 1.04,
    })
  })

  test('caps the pull-down deformation at 8% narrower and 1.5x radius', () => {
    const capped = computeJelly({ baseRadius: 22, overDrag: 60, pull: 'down' })

    expect(capped).toEqual({ borderRadius: 33, scaleX: 0.92, scaleY: 1.08 })
    expect(computeJelly({ baseRadius: 22, overDrag: 500, pull: 'down' })).toEqual(capped)
  })

  test('caps the pull-up deformation at 8% wider and 1.5x radius', () => {
    const capped = computeJelly({ baseRadius: 22, overDrag: 60, pull: 'up' })

    expect(capped).toEqual({ borderRadius: 33, scaleX: 1.08, scaleY: 1.08 })
    expect(computeJelly({ baseRadius: 22, overDrag: 500, pull: 'up' })).toEqual(capped)
  })
})

describe('rubberBandOffset', () => {
  test('damps every drag from rest (no 1:1 free travel)', () => {
    expect(rubberBandOffset(10)).toBe(3)
    expect(rubberBandOffset(-10)).toBe(-3)
  })

  test('keeps 30% damping shape over raw drag distance', () => {
    expect(rubberBandOffset(20)).toBe(6)
    expect(rubberBandOffset(-20)).toBe(-6)
  })

  test('caps the container travel at 10px in both directions', () => {
    expect(rubberBandOffset(40)).toBe(10)
    expect(rubberBandOffset(-40)).toBe(-10)
    expect(rubberBandOffset(1000)).toBe(10)
    expect(rubberBandOffset(-1000)).toBe(-10)
  })
})

describe('contentRubberBandOffset', () => {
  test('damps every drag from rest (no 1:1 free travel)', () => {
    expect(contentRubberBandOffset(10)).toBe(3)
    expect(contentRubberBandOffset(-10)).toBe(-3)
  })

  test('slides content at 30% of raw drag distance', () => {
    expect(contentRubberBandOffset(50)).toBe(15)
    expect(contentRubberBandOffset(-50)).toBe(-15)
  })

  test('caps the content slide at 30px in both directions', () => {
    expect(contentRubberBandOffset(200)).toBe(30)
    expect(contentRubberBandOffset(-200)).toBe(-30)
    expect(contentRubberBandOffset(1000)).toBe(30)
    expect(contentRubberBandOffset(-1000)).toBe(-30)
  })
})
