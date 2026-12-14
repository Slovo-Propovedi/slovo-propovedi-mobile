import { type Ref, type RefObject } from 'react'
import { type ViewInstance } from 'react-native'
import { type AnchorRect } from 'shared/ui/menu'
import { type PressableButtonProps } from 'shared/ui/pressable-button'

export interface TrackListItemMenu {
  handleItemPress: () => void
  handleToggleCache: () => Promise<void>
  handleToggleMenu: () => void
  isMenuOpen: boolean
  menuAnchor: AnchorRect | null
  /** TV: the ⋯ trigger ref the closed menu returns focus to. */
  menuButtonRef: RefObject<null | ViewInstance>
  menuTriggerProps: Pick<PressableButtonProps, 'onContextMenu' | 'onLongPress'>
  /** Trigger ref the row hands to the content: measures the anchor and feeds the list-focus gate. */
  menuTriggerRef: Ref<ViewInstance>
}

export const assignFocusRef = (ref: Ref<ViewInstance> | undefined, node: null | ViewInstance) => {
  if (typeof ref === 'function') ref(node)
  else if (ref !== null && ref !== undefined) ref.current = node
}
