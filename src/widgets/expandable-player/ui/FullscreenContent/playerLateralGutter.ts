// One lateral gutter shared by the fullscreen player's progress block and the
// inline queue (header, compact cover row, queue rows), so the bar, the times,
// the title and the list content all line up on the same left/right edges.
// Twice the generic INDENTS.medium (16) scale, so every surface gets generous
// air from the screen edge; the transport and actions rows add a second copy.
const PLAYER_LATERAL_GUTTER = 40

/**
 * Shared gutter plus one lateral safe-area inset.
 * @param inset - Side safe-area inset in dp.
 */
export const playerLateralGutterEdge = (inset: number) => PLAYER_LATERAL_GUTTER + inset

/**
 * Left and right gutter of the player surface with its safe-area insets.
 * @param insets - Lateral safe-area insets.
 * @param insets.left - Left safe-area inset.
 * @param insets.right - Right safe-area inset.
 */
export const playerLateralGutter = (insets: { left: number; right: number }) => ({
  left: playerLateralGutterEdge(insets.left),
  right: playerLateralGutterEdge(insets.right),
})
