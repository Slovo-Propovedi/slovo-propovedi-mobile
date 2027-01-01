import { StyleSheet, type ViewStyle } from 'react-native'
import { type MenuPosition } from './computeMenuPosition'
import { MENU_MAX_WIDTH } from './menuConstants'

export const anchoredDropdownStyles = StyleSheet.create({
  backdrop: { flex: 1 },
  // A native Modal opens its own view hierarchy, so the gesture root fills it.
  gestureRoot: { flex: 1 },
  // Inner layer holding the menu rows; shrinks at the surface maxHeight cap so
  // the inner ScrollView can shrink exactly as it did without the wrapper.
  menuContent: { flexShrink: 1 },
})

/**
 * Static style of the dropdown surface: absolute placement at the computed
 * position, hidden until measured, interactive only while open, and clipped to
 * the rounded menu bounds so jelly deformation, content slide and the touch
 * glow never leak outside.
 * @param params - Visibility gates, height cap and computed placement.
 * @param params.isMeasured - Menu height measured; gates visibility and interactions.
 * @param params.isOpen - Presence phase is open; gates interactivity.
 * @param params.maxHeight - Viewport height cap for the menu container.
 * @param params.position - Computed menu top/right placement.
 * @returns Static surface style.
 */
export const getAnchoredSurfaceStyle = ({
  isMeasured,
  isOpen,
  maxHeight,
  position,
}: {
  isMeasured: boolean
  isOpen: boolean
  maxHeight: number
  position: MenuPosition
}): ViewStyle => ({
  maxHeight,
  // Kernel-wide width cap: every anchored menu wraps long labels at this width.
  maxWidth: MENU_MAX_WIDTH,
  opacity: isMeasured ? 1 : 0,
  overflow: 'hidden',
  pointerEvents: isOpen && isMeasured ? 'auto' : 'none',
  position: 'absolute',
  right: position.right,
  top: position.top,
})
