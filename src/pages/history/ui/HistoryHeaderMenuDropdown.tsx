import { type RefObject } from 'react'
import { type ViewInstance } from 'react-native'
import { type AnchorRect, MenuDropdown } from 'shared/ui/menu'

export interface HistoryHeaderMenuDropdownProps {
  anchor: AnchorRect | null
  /** Distance from the header trigger button's right edge to its dots glyph edge. */
  anchorContentInset?: number
  anchorRef?: RefObject<null | ViewInstance>
  onClear: () => void
  onClose: () => void
  visible: boolean
}

export const HistoryHeaderMenuDropdown = ({
  anchor,
  anchorContentInset,
  anchorRef,
  onClear,
  onClose,
  visible,
}: HistoryHeaderMenuDropdownProps) => (
  <MenuDropdown
    anchor={anchor}
    visible={visible}
    onClose={onClose}
    anchorRef={anchorRef}
    anchorContentInset={anchorContentInset}
    items={[{ icon: 'time-outline', onPress: onClear, text: 'Очистить историю' }]}
  />
)
