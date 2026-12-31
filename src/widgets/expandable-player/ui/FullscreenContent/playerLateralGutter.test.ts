import { PLAYLIST_DOTS_ICON_SIZE } from 'entities/track-list'
import { PLAYER_TRANSPORT_SLOTS } from 'shared/ui/layout'
import { PLAYER_CONTROL_CHIP_SIZE } from 'shared/ui/player-control-chip/playerControlChipSize'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { MENU_ICON_OPTICAL_SIZE } from './expandedControlsStyles'
import {
  playerLateralGutter,
  playerLateralGutterEdge,
  wideActionsClusterRight,
} from './playerLateralGutter'

// One small gutter matching the reference app: the player content runs nearly
// to the screen edge.
const PLAYER_GUTTER = INDENTS.highest

// Icon-font right side-bearings of the two ⋮ glyphs (em fractions): the visible
// ink ends this far before the glyph advance box edge.
const ENTYPO_DOTS_RIGHT_BEARING_EM = 20 / 512
const MCI_DOTS_RIGHT_BEARING_EM = 85 / 512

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

describe('wideActionsClusterRight', () => {
  // Visible ink offset of the cluster's menu dots, measured inward from the
  // cluster container's right edge.
  const clusterDotsInset = () => {
    const buttonWidth = PLAYER_CONTROL_CHIP_SIZE + INDENTS.low * 2

    return (
      INDENTS.high -
      (buttonWidth - PLAYER_TRANSPORT_SLOTS.side.size) / 2 +
      INDENTS.low +
      (PLAYER_CONTROL_CHIP_SIZE - MENU_ICON_OPTICAL_SIZE) / 2 +
      ENTYPO_DOTS_RIGHT_BEARING_EM * MENU_ICON_OPTICAL_SIZE
    )
  }

  // Visible ink offset of the wide queue row's dots, measured inward from the
  // panel gutter.
  const queueDotsInset = () => {
    const buttonWidth = Math.max(MIN_TOUCH_TARGET, PLAYLIST_DOTS_ICON_SIZE + INDENTS.low * 2)

    return (
      (buttonWidth - PLAYLIST_DOTS_ICON_SIZE) / 2 +
      MCI_DOTS_RIGHT_BEARING_EM * PLAYLIST_DOTS_ICON_SIZE
    )
  }

  test.each([0, 20])(
    'lines the cluster visible menu dots up with the wide queue row dots (insets.right = %i)',
    insetRight => {
      const clusterVisualRight = wideActionsClusterRight(insetRight) + clusterDotsInset()
      const queueVisualRight = INDENTS.high + insetRight + queueDotsInset()

      expect(clusterVisualRight).toBeCloseTo(queueVisualRight, 6)
    },
  )
})
