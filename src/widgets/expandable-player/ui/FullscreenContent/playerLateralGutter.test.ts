import { INDENTS } from 'shared/ui/theme'
import { playerLateralGutter, playerLateralGutterEdge } from './playerLateralGutter'

describe('playerLateralGutter', () => {
  test('composes the shared gutter with the lateral safe-area insets', () => {
    expect(playerLateralGutter({ left: 12, right: 20 })).toEqual({
      left: INDENTS.medium + 12,
      right: INDENTS.medium + 20,
    })
  })

  test('exposes the single-edge form used by the compact slot', () => {
    expect(playerLateralGutterEdge(12)).toBe(INDENTS.medium + 12)
  })
})
