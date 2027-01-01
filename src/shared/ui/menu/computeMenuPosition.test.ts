import {
  computeMenuPosition,
  getMenuEffectiveMaxHeight,
  MENU_MAX_HEIGHT_ABSOLUTE,
} from './computeMenuPosition'
import { MENU_CONTENT_INSET } from './menuConstants'

const WINDOW = { height: 844, width: 390 }
const GAP = 4
// Anchor at x=300, width=44 (right edge 344): the menu right edge sits
// MENU_CONTENT_INSET past the anchor's right edge, so its divider right end
// aligns with the anchor's right edge: 390 - 344 - 24 = 22.
const ANCHOR_RIGHT = 22

describe('computeMenuPosition', () => {
  test('places the menu above the anchor when there is room', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 500 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
    )

    expect(position).toEqual({ right: ANCHOR_RIGHT, top: 396 })
  })

  test('flips below the anchor when there is no room above', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 50 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
    )

    expect(position).toEqual({ right: ANCHOR_RIGHT, top: 90 })
  })

  test('flips a capped-tall menu below the anchor instead of pinning it at the top', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 50 },
      { height: MENU_MAX_HEIGHT_ABSOLUTE, width: 160 },
      WINDOW,
      GAP,
    )

    expect(position).toEqual({ right: ANCHOR_RIGHT, top: 90 })
  })

  test('clamps top so the menu never leaves the window', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 500 },
      { height: 800, width: 160 },
      WINDOW,
      GAP,
    )

    expect(position.top).toBe(40)
  })

  test('clamps right so the menu never leaves the window horizontally', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 0, y: 500 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
    )

    expect(position.right).toBe(226)
  })

  test('offsets the menu right edge past the anchor right edge by the content inset', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 346, y: 500 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
    )

    // Anchor flush at the viewport right edge (346 + 44 = 390): preferred = 390 - 390 - 24.
    expect(position.right).toBe(GAP)
  })

  test('keeps the divider right end on the anchor right edge', () => {
    const anchorRight = 300 + 44
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 500 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
    )

    // Menu right edge sits MENU_CONTENT_INSET past the anchor; the divider inset
    // inside the menu brings the divider right end back to the anchor right edge.
    expect(WINDOW.width - position.right - MENU_CONTENT_INSET).toBe(anchorRight)
  })
})

describe('getMenuEffectiveMaxHeight', () => {
  test('caps the menu to the window height minus both gap margins on a short viewport', () => {
    expect(getMenuEffectiveMaxHeight({ height: 600 }, GAP)).toBe(592)
  })

  test('never exceeds the absolute ceiling on a tall viewport', () => {
    expect(getMenuEffectiveMaxHeight({ height: 1200 }, GAP)).toBe(MENU_MAX_HEIGHT_ABSOLUTE)
  })

  test('keeps the viewport cap at the exact ceiling boundary', () => {
    expect(getMenuEffectiveMaxHeight({ height: MENU_MAX_HEIGHT_ABSOLUTE + 2 * GAP }, GAP)).toBe(
      MENU_MAX_HEIGHT_ABSOLUTE,
    )
  })
})

describe('computeMenuPosition below placement', () => {
  test('opens below the anchor even when it would also fit above', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 500 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
      'below',
    )

    expect(position).toEqual({ right: ANCHOR_RIGHT, top: 540 })
  })

  test('flips above only when the menu cannot fit below', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 710 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
      'below',
    )

    expect(position).toEqual({ right: ANCHOR_RIGHT, top: 606 })
  })

  test('clamps top so the menu never leaves the window', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 300, y: 704 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
      'below',
    )

    expect(position.top).toBe(740)
  })

  test('clamps right exactly like the default placement', () => {
    const position = computeMenuPosition(
      { height: 36, width: 44, x: 0, y: 500 },
      { height: 100, width: 160 },
      WINDOW,
      GAP,
      'below',
    )

    expect(position.right).toBe(226)
  })
})
