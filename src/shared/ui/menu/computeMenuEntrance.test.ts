import { computeEntranceTransform, computeMenuPivot } from './computeMenuEntrance'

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
