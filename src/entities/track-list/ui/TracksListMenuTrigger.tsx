import { MaterialCommunityIcons } from '@expo/vector-icons'
import { forwardRef } from 'react'
import { type ViewInstance } from 'react-native'
import { IconButton } from 'shared/ui/icon-button'
import { type ThemeColors } from 'shared/ui/theme'
import { PLAYLIST_DOTS_ICON_SIZE } from './playlistVariantStyles'
import { createTracksListStyles } from './styles'
import { type TracksListItemVariant } from './types'

const DEFAULT_DOTS_ICON_SIZE = 20

export const TracksListMenuTrigger = forwardRef<
  ViewInstance,
  {
    /** Native TV: whether the trigger may take D-pad focus; `undefined` keeps the default. */
    focusable?: boolean
    isMenuOpen: boolean
    /** Native TV: the trigger gained native focus (the list records its ordinal). */
    onFocus?: () => void
    onPress: () => void
    /** Roving tab stop inside a gated list; `undefined` keeps the default tab order. */
    tabIndex?: -1 | 0
    /** Palette text color for the playlist variant's closed state. */
    textColor?: string
    theme: ThemeColors
    variant: TracksListItemVariant
  }
>(({ focusable, isMenuOpen, onFocus, onPress, tabIndex, textColor, theme, variant }, ref) => {
  const styles = createTracksListStyles(theme)
  const isPlaylist = variant === 'playlist'
  const closedColor = isPlaylist && textColor !== undefined ? textColor : theme.textMuted
  // An open menu tints the trigger primary in both variants; the playlist row
  // itself stays flat (no fill), so the dots are the only open-state cue.
  const color = isMenuOpen ? theme.primary : closedColor
  const size = isPlaylist ? PLAYLIST_DOTS_ICON_SIZE : DEFAULT_DOTS_ICON_SIZE

  return (
    <IconButton
      ref={ref}
      onPress={onPress}
      onFocus={onFocus}
      tabIndex={tabIndex}
      focusable={focusable}
      style={styles.dotsButton}
      accessibilityLabel='Меню трека'
      Icon={<MaterialCommunityIcons size={size} color={color} name='dots-horizontal' />}
    />
  )
})
TracksListMenuTrigger.displayName = 'TracksListMenuTrigger'
