import { INDENTS } from 'shared/ui/theme'

// One lateral gutter shared by the fullscreen player's progress block,
// transport/actions rows and the inline queue (header, compact cover row, queue
// rows), so the bar, the times, the title and the list content all line up on
// the same left/right edges. 32 (INDENTS.highest) is the user's final value:
// content sits close to the screen edge without hugging it.
export const PLAYER_LATERAL_GUTTER = INDENTS.highest

/**
 * Shared gutter plus one lateral safe-area inset.
 * @param inset - Side safe-area inset in dp.
 */
export const playerLateralGutterEdge = (inset: number) => {
  'worklet'

  return PLAYER_LATERAL_GUTTER + inset
}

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
