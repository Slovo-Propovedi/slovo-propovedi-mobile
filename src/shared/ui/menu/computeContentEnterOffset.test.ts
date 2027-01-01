import { computeContentEnterOffset } from './computeContentEnterOffset'
import { MENU_CONTENT_ENTER_PARALLAX } from './menuConstants'

describe('computeContentEnterOffset', () => {
  test('moves an above-menu content vertically only, dropping the side anchor offset', () => {
    // Anchor sits far right (the row's ⋯ button), menu opens above it: |dy| > |dx|.
    expect(computeContentEnterOffset({ x: 350, y: 520 }, { x: 200, y: 300 }, 0)).toEqual({
      translateX: 0,
      translateY: 220 * MENU_CONTENT_ENTER_PARALLAX,
    })
  })

  test('moves a below-menu content vertically only (header trigger near the top)', () => {
    expect(computeContentEnterOffset({ x: 320, y: 60 }, { x: 200, y: 240 }, 0)).toEqual({
      translateX: 0,
      translateY: -180 * MENU_CONTENT_ENTER_PARALLAX,
    })
  })

  test('moves a side-opening menu content horizontally only', () => {
    expect(computeContentEnterOffset({ x: 380, y: 300 }, { x: 100, y: 280 }, 0)).toEqual({
      translateX: 280 * MENU_CONTENT_ENTER_PARALLAX,
      translateY: 0,
    })
  })

  test('prefers the vertical axis when both deltas tie', () => {
    expect(computeContentEnterOffset({ x: 100, y: 100 }, { x: 0, y: 0 }, 0)).toEqual({
      translateX: 0,
      translateY: 100 * MENU_CONTENT_ENTER_PARALLAX,
    })
  })

  test('scales the dominant offset down with progress and settles at zero', () => {
    expect(computeContentEnterOffset({ x: 350, y: 520 }, { x: 200, y: 300 }, 0.5)).toEqual({
      translateX: 0,
      translateY: 110 * MENU_CONTENT_ENTER_PARALLAX,
    })
    expect(computeContentEnterOffset({ x: 350, y: 520 }, { x: 200, y: 300 }, 1)).toEqual({
      translateX: 0,
      translateY: 0,
    })
  })
})
