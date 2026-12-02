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
    isMenuOpen: boolean
    onPress: () => void
    theme: ThemeColors
    variant: TracksListItemVariant
  }
>(({ isMenuOpen, onPress, theme, variant }, ref) => {
  const styles = createTracksListStyles(theme)
  const isPlaylist = variant === 'playlist'
  const color = isPlaylist && isMenuOpen ? theme.primary : theme.textMuted
  const size = isPlaylist ? PLAYLIST_DOTS_ICON_SIZE : DEFAULT_DOTS_ICON_SIZE

  return (
    <IconButton
      ref={ref}
      onPress={onPress}
      style={styles.dotsButton}
      accessibilityLabel='Меню трека'
      Icon={<MaterialCommunityIcons size={size} color={color} name='dots-horizontal' />}
    />
  )
})
TracksListMenuTrigger.displayName = 'TracksListMenuTrigger'
