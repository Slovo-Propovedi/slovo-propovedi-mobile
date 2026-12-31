import {
  computeEntranceTransform,
  computeJelly,
  computeMenuPivot,
  rubberBandOffset,
} from './computeMenuAnimation'

describe('computeEntranceTransform', () => {
  test('does not translate at full scale', () => {
    expect(
      computeEntranceTransform({
        anchorCenterX: 100,
        anchorCenterY: 200,
        menuCenterX: 150,
        menuCenterY: 300,
        scale: 1,
      }),
    ).toEqual({ translateX: 0, translateY: 0 })
  })

  test('pins the anchor point while the menu scales around its own center', () => {
    expect(
      computeEntranceTransform({
        anchorCenterX: 100,
        anchorCenterY: 200,
        menuCenterX: 150,
        menuCenterY: 300,
        scale: 0.2,
      }),
    ).toEqual({ translateX: -40, translateY: -80 })
  })

  test('needs no translation when the anchor sits at the menu center', () => {
    expect(
      computeEntranceTransform({
        anchorCenterX: 150,
        anchorCenterY: 300,
        menuCenterX: 150,
        menuCenterY: 300,
        scale: 0.2,
      }),
    ).toEqual({ translateX: 0, translateY: 0 })
  })
})

describe('computeMenuPivot', () => {
  test('is the anchor-to-menu-center delta in window coordinates', () => {
    expect(
      computeMenuPivot({
        anchorRect: { height: 36, width: 44, x: 300, y: 500 },
        menuHeight: 100,
        menuWidth: 160,
        position: { right: 46, top: 396 },
        viewportWidth: 390,
      }),
    ).toEqual({ translateX: 58, translateY: 72 })
  })
})

describe('computeJelly', () => {
  test('stays undeformed without over-drag', () => {
    expect(computeJelly({ baseRadius: 22, overDrag: 0 })).toEqual({
      borderRadius: 22,
      scaleX: 1,
      scaleY: 1,
    })
    expect(computeJelly({ baseRadius: 22, overDrag: -10 })).toEqual({
      borderRadius: 22,
      scaleX: 1,
      scaleY: 1,
    })
  })

  test('narrows width and stretches height proportionally to the over-drag', () => {
    expect(computeJelly({ baseRadius: 22, overDrag: 30 })).toEqual({
      borderRadius: 27.5,
      scaleX: 0.96,
      scaleY: 1.04,
    })
  })

  test('caps the deformation at 8% scale and 1.5x radius', () => {
    const capped = computeJelly({ baseRadius: 22, overDrag: 60 })

    expect(capped).toEqual({ borderRadius: 33, scaleX: 0.92, scaleY: 1.08 })
    expect(computeJelly({ baseRadius: 22, overDrag: 500 })).toEqual(capped)
  })
})

describe('rubberBandOffset', () => {
  test('follows the finger 1:1 within the free-space limit', () => {
    expect(rubberBandOffset(40, 100)).toBe(40)
    expect(rubberBandOffset(-100, 100)).toBe(-100)
  })

  test('damps the overshoot beyond the limit at 30% of the extra distance', () => {
    expect(rubberBandOffset(200, 100)).toBe(130)
    expect(rubberBandOffset(-200, 100)).toBe(-130)
  })

  test('caps the extra travel at 60px in both directions', () => {
    expect(rubberBandOffset(1000, 100)).toBe(160)
    expect(rubberBandOffset(-1000, 100)).toBe(-160)
  })

  test('damps from zero when the edge leaves no free space', () => {
    expect(rubberBandOffset(10, 0)).toBe(3)
    expect(rubberBandOffset(-10, -5)).toBe(-3)
  })
})
