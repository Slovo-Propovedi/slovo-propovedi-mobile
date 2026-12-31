import { type StyleProp, type ViewStyle } from 'react-native'
import { PLAYLIST_DOTS_ICON_SIZE } from 'entities/track-list'
import { PLAYER_TRANSPORT_SLOTS } from 'shared/ui/layout'
import { PLAYER_CONTROL_CHIP_SIZE } from 'shared/ui/player-control-chip/playerControlChipSize'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { MENU_ICON_OPTICAL_SIZE } from './expandedControlsStyles'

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

// Right side-bearings of the two ⋮ glyphs in their icon fonts (em fractions).
// Both glyphs are centred in their advance box, so the visible ink edge sits
// this much further in than the box edge: Entypo dots-three-horizontal ends
// 20/512 em early, MaterialCommunityIcons dots-horizontal 85/512 em early.
const ENTYPO_DOTS_RIGHT_BEARING_EM = 20 / 512
const MCI_DOTS_RIGHT_BEARING_EM = 85 / 512

// Cluster ⋮: a side slot (margin INDENTS.high, width side slot) centres an
// IconButton (padding INDENTS.low) around the control chip, which centres the
// optical menu glyph. A button wider than its slot overflows both sides by half
// the difference.
const CLUSTER_MENU_BUTTON_WIDTH = PLAYER_CONTROL_CHIP_SIZE + INDENTS.low * 2
const CLUSTER_MENU_GLYPH_INSET =
  INDENTS.high -
  (CLUSTER_MENU_BUTTON_WIDTH - PLAYER_TRANSPORT_SLOTS.side.size) / 2 +
  INDENTS.low +
  (PLAYER_CONTROL_CHIP_SIZE - MENU_ICON_OPTICAL_SIZE) / 2 +
  ENTYPO_DOTS_RIGHT_BEARING_EM * MENU_ICON_OPTICAL_SIZE

// Queue row ⋮: the wide panel gutter (INDENTS.high + inset) puts the row content
// edge on the gutter (playlistInlineRowStyle zeroes the row padding) and its
// IconButton keeps at least MIN_TOUCH_TARGET around the dots glyph.
const QUEUE_DOTS_BUTTON_WIDTH = Math.max(
  MIN_TOUCH_TARGET,
  PLAYLIST_DOTS_ICON_SIZE + INDENTS.low * 2,
)
const QUEUE_DOTS_GLYPH_INSET =
  (QUEUE_DOTS_BUTTON_WIDTH - PLAYLIST_DOTS_ICON_SIZE) / 2 +
  MCI_DOTS_RIGHT_BEARING_EM * PLAYLIST_DOTS_ICON_SIZE

// Air the cluster's visible ⋮ carries beyond the queue row's ⋮ from the gutter.
const WIDE_ACTIONS_CLUSTER_VISUAL_OVERSHOOT = CLUSTER_MENU_GLYPH_INSET - QUEUE_DOTS_GLYPH_INSET

/**
 * Right inset of the wide actions cluster so its visible ⋮ ink lines up with
 * the wide queue rows' ⋮ ink on the panel gutter's visual edge.
 * @param insetRight - Right safe-area inset in dp.
 */
export const wideActionsClusterRight = (insetRight: number) =>
  INDENTS.high + insetRight - WIDE_ACTIONS_CLUSTER_VISUAL_OVERSHOOT

/**
 * Wide actions cluster style: the shared cluster box plus its visual right
 * offset and the bottom chrome offset.
 * @param styles - Player styles carrying the cluster box.
 * @param styles.wideActionsCluster - Shared cluster box style.
 * @param insets - Player surface safe-area insets.
 * @param insets.right - Right safe-area inset.
 * @param bottom - Bottom chrome padding in dp.
 */
export const wideActionsClusterStyle = (
  styles: { wideActionsCluster: StyleProp<ViewStyle> },
  insets: { right: number },
  bottom: number,
) => [styles.wideActionsCluster, { bottom, right: wideActionsClusterRight(insets.right) }]
