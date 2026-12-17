import { Ionicons } from '@expo/vector-icons'
import { forwardRef } from 'react'
import { type ViewInstance } from 'react-native'
import { IconButton } from 'shared/ui/icon-button'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { styles } from './SearchBar.styles'

const CLEAR_LABEL = 'Очистить'
const CLEAR_ICON_SIZE = 28

/**
 * The inline ⊗ chip: resets a non-empty query without closing the search.
 * @param root0 - Component props.
 * @param root0.focusable - Whether the chip may take keyboard focus; a hidden field's chip must not.
 * @param root0.nextFocusLeft - Explicit D-pad Left target (the search field tag).
 * @param root0.onPress - Query-clearing handler owned by the search bar.
 */
export const SearchBarClearButton = forwardRef<
  ViewInstance,
  {
    focusable?: boolean
    nextFocusDown?: number
    nextFocusLeft?: number
    onPress: () => void
  }
>(({ focusable, nextFocusDown, nextFocusLeft, onPress }, ref) => {
  const { currentTheme } = useTheme()

  return (
    <IconButton
      ref={ref}
      onPress={onPress}
      hitSlop={INDENTS.low}
      focusable={focusable}
      style={styles.clearButton}
      nextFocusDown={nextFocusDown}
      nextFocusLeft={nextFocusLeft}
      accessibilityLabel={CLEAR_LABEL}
      tabIndex={focusable === false ? -1 : undefined}
      Icon={<Ionicons name='close-circle' size={CLEAR_ICON_SIZE} color={currentTheme.textMuted} />}
    />
  )
})
SearchBarClearButton.displayName = 'SearchBarClearButton'
