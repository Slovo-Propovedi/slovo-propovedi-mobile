import {
  computeJelly,
  computeMenuDragLimits,
  contentRubberBandOffset,
  rubberBandOffset,
} from './computeMenuAnimation'

describe('computeJelly', () => {
  test('stays undeformed without over-drag on either edge', () => {
    expect(computeJelly({ baseRadius: 22, edge: 'top', overDrag: 0 })).toEqual({
      borderRadius: 22,
      scaleX: 1,
      scaleY: 1,
    })
    expect(computeJelly({ baseRadius: 22, edge: 'bottom', overDrag: -10 })).toEqual({
      borderRadius: 22,
      scaleX: 1,
      scaleY: 1,
    })
  })

  test('narrows the width at the top edge and grows the height proportionally', () => {
    expect(computeJelly({ baseRadius: 22, edge: 'top', overDrag: 30 })).toEqual({
      borderRadius: 27.5,
      scaleX: 0.96,
      scaleY: 1.04,
    })
  })

  test('widens the width at the bottom edge and grows the height proportionally', () => {
    expect(computeJelly({ baseRadius: 22, edge: 'bottom', overDrag: 30 })).toEqual({
      borderRadius: 27.5,
      scaleX: 1.04,
      scaleY: 1.04,
    })
  })

  test('caps the top-edge deformation at 8% narrower and 1.5x radius', () => {
    const capped = computeJelly({ baseRadius: 22, edge: 'top', overDrag: 60 })

    expect(capped).toEqual({ borderRadius: 33, scaleX: 0.92, scaleY: 1.08 })
    expect(computeJelly({ baseRadius: 22, edge: 'top', overDrag: 500 })).toEqual(capped)
  })

  test('caps the bottom-edge deformation at 8% wider and 1.5x radius', () => {
    const capped = computeJelly({ baseRadius: 22, edge: 'bottom', overDrag: 60 })

    expect(capped).toEqual({ borderRadius: 33, scaleX: 1.08, scaleY: 1.08 })
    expect(computeJelly({ baseRadius: 22, edge: 'bottom', overDrag: 500 })).toEqual(capped)
  })
})

describe('computeMenuDragLimits', () => {
  test('gives equal free travel up and down for equal gaps', () => {
    expect(
      computeMenuDragLimits({ gap: 4, menuHeight: 300, top: 104, viewportHeight: 508 }),
    ).toEqual({ downLimit: 100, upLimit: 100 })
  })

  test('clamps each limit to zero when the menu touches that edge', () => {
    expect(computeMenuDragLimits({ gap: 4, menuHeight: 100, top: 0, viewportHeight: 400 })).toEqual(
      { downLimit: 296, upLimit: 0 },
    )
    expect(
      computeMenuDragLimits({ gap: 4, menuHeight: 100, top: 300, viewportHeight: 400 }),
    ).toEqual({ downLimit: 0, upLimit: 296 })
  })
})

describe('rubberBandOffset', () => {
  test('follows the finger 1:1 within the free-space limit', () => {
    expect(rubberBandOffset(40, 100)).toBe(40)
    expect(rubberBandOffset(-100, 100)).toBe(-100)
  })

  test('damps the overshoot beyond the limit at 30% of the extra distance', () => {
    expect(rubberBandOffset(120, 100)).toBe(106)
    expect(rubberBandOffset(-120, 100)).toBe(-106)
  })

  test('caps the container extra travel at 10px in both directions', () => {
    expect(rubberBandOffset(200, 100)).toBe(110)
    expect(rubberBandOffset(-200, 100)).toBe(-110)
    expect(rubberBandOffset(1000, 100)).toBe(110)
    expect(rubberBandOffset(-1000, 100)).toBe(-110)
  })

  test('damps from zero when the edge leaves no free space', () => {
    expect(rubberBandOffset(10, 0)).toBe(3)
    expect(rubberBandOffset(-10, -5)).toBe(-3)
  })
})

describe('contentRubberBandOffset', () => {
  test('stays at rest within the free-space limit', () => {
    expect(typeof contentRubberBandOffset).toBe('function')
    expect(contentRubberBandOffset(40, 100)).toBe(0)
    expect(contentRubberBandOffset(-100, 100)).toBe(0)
  })

  test('slides the content past the edge at 30% of the overshoot', () => {
    expect(contentRubberBandOffset(150, 100)).toBe(15)
    expect(contentRubberBandOffset(-150, 100)).toBe(-15)
  })

  test('caps the content slide at 30px in both directions', () => {
    expect(contentRubberBandOffset(200, 100)).toBe(30)
    expect(contentRubberBandOffset(-200, 100)).toBe(-30)
    expect(contentRubberBandOffset(1000, 100)).toBe(30)
    expect(contentRubberBandOffset(-1000, 100)).toBe(-30)
  })

  test('slides immediately when the edge leaves no free space', () => {
    expect(contentRubberBandOffset(10, 0)).toBe(3)
    expect(contentRubberBandOffset(-10, -5)).toBe(-3)
  })
})
