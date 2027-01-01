import {
  computeEntranceTransform,
  computeMenuPivot,
  computeMenuShapeSize,
  computeMenuStartDiameter,
} from './computeMenuEntrance'

describe('computeMenuStartDiameter', () => {
  test('is the circle diameter fitted into the button box (the shorter side)', () => {
    expect(computeMenuStartDiameter({ height: 36, width: 44, x: 0, y: 0 })).toBe(36)
    expect(computeMenuStartDiameter({ height: 48, width: 48, x: 0, y: 0 })).toBe(48)
  })

  test('is zero when the anchor is unknown (patched scale fallback)', () => {
    expect(computeMenuStartDiameter(null)).toBe(0)
  })
})

describe('computeMenuShapeSize', () => {
  test('starts as the button circle on both axes', () => {
    expect(
      computeMenuShapeSize({ diameter: 36, menuHeight: 100, menuWidth: 160, progress: 0 }),
    ).toEqual({ height: 36, width: 36 })
  })

  test('lands exactly on the measured menu box at full progress (no-jump handoff)', () => {
    expect(
      computeMenuShapeSize({ diameter: 36, menuHeight: 100, menuWidth: 160, progress: 1 }),
    ).toEqual({ height: 100, width: 160 })
  })

  test('grows width and height independently along progress', () => {
    expect(
      computeMenuShapeSize({ diameter: 36, menuHeight: 100, menuWidth: 160, progress: 0.5 }),
    ).toEqual({ height: 68, width: 98 })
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

describe('computeEntranceTransform', () => {
  test('does not translate at full progress (resting placement)', () => {
    expect(
      computeEntranceTransform({
        diameter: 36,
        menuHeight: 100,
        menuWidth: 160,
        pin: 'top',
        pivotX: 58,
        pivotY: 72,
        progress: 1,
      }),
    ).toEqual({ translateX: 0, translateY: 0 })
  })

  test('centres the button-sized circle on the anchor for a top-pinned menu', () => {
    // anchor 44x36 at (300, 500) → center (322, 518); menu box 160x100, right 22, top 396.
    const pivot = computeMenuPivot({
      anchorRect: { height: 36, width: 44, x: 300, y: 500 },
      menuHeight: 100,
      menuWidth: 160,
      position: { right: 22, top: 396 },
      viewportWidth: 390,
    })
    const transform = computeEntranceTransform({
      diameter: 36,
      menuHeight: 100,
      menuWidth: 160,
      pin: 'top',
      pivotX: pivot.translateX,
      pivotY: pivot.translateY,
      progress: 0,
    })
    // Full box center (390-22-80, 396+50) = (288, 446). A top/right-pinned box
    // shrunk to 36x36 sits at center (288 + 62, 446 - 32) = (350, 414).
    expect(350 + transform.translateX).toBeCloseTo(322)
    expect(414 + transform.translateY).toBeCloseTo(518)
  })

  test('centres the button-sized circle on the anchor for a bottom-pinned menu', () => {
    // Sheet variant: box right edge = anchor right (344), bottom edge = anchor top (500).
    // Full box center (344-80, 500-50) = (264, 450), pivot = (322-264, 518-450) = (58, 68).
    const transform = computeEntranceTransform({
      diameter: 36,
      menuHeight: 100,
      menuWidth: 160,
      pin: 'bottom',
      pivotX: 58,
      pivotY: 68,
      progress: 0,
    })
    // Bottom/right-pinned box shrunk to 36x36 sits at center (264 + 62, 450 + 32) = (326, 482).
    expect(326 + transform.translateX).toBeCloseTo(322)
    expect(482 + transform.translateY).toBeCloseTo(518)
  })

  test('interpolates the circle centre from the button to the menu center', () => {
    const pivot = computeMenuPivot({
      anchorRect: { height: 36, width: 44, x: 300, y: 500 },
      menuHeight: 100,
      menuWidth: 160,
      position: { right: 22, top: 396 },
      viewportWidth: 390,
    })
    const transform = computeEntranceTransform({
      diameter: 36,
      menuHeight: 100,
      menuWidth: 160,
      pin: 'top',
      pivotX: pivot.translateX,
      pivotY: pivot.translateY,
      progress: 0.5,
    })
    // Mid box (p=0.5): 98x68, center (288 + 31, 446 - 16) = (319, 430);
    // t = 0.5 * (34 - 62, 72 + 32) = (-14, 52) → center (305, 482).
    expect(319 + transform.translateX).toBeCloseTo(305)
    expect(430 + transform.translateY).toBeCloseTo(482)
  })
})
