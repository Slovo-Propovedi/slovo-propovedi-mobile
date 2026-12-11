import { playerLateralGutter, playerLateralGutterEdge } from './playerLateralGutter'

// Wider than the generic INDENTS.medium (16) so every player surface breathes.
const PLAYER_GUTTER = 20

describe('playerLateralGutter', () => {
  test('composes the shared gutter with the lateral safe-area insets', () => {
    expect(playerLateralGutter({ left: 12, right: 20 })).toEqual({
      left: PLAYER_GUTTER + 12,
      right: PLAYER_GUTTER + 20,
    })
  })

  test('exposes the single-edge form used by the compact slot', () => {
    expect(playerLateralGutterEdge(12)).toBe(PLAYER_GUTTER + 12)
  })
})
