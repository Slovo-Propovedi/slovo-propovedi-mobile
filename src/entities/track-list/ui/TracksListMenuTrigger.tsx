import { MaterialCommunityIcons } from '@expo/vector-icons'
import { forwardRef } from 'react'
import { type FocusEvent, type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { IconButton } from 'shared/ui/icon-button'
import { useMenuTriggerFade } from 'shared/ui/menu'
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
    /** Native D-pad: explicit Down route of the menu stop. */
    nextFocusDown?: number
    /** Native D-pad: explicit Left route of the menu stop. */
    nextFocusLeft?: number
    /** Native D-pad: explicit Right route of the menu stop. */
    nextFocusRight?: number
    /** Native D-pad: explicit Up route of the menu stop. */
    nextFocusUp?: number
    /** Native TV: the trigger gained native focus (the list records its ordinal). */
    onFocus?: (event: FocusEvent) => void
    onPress: () => void
    /** Native D-pad: prevents the bubbling focus event from reaching the row stop. */
    stopFocusPropagation?: boolean
    /** Roving tab stop inside a gated list; `undefined` keeps the default tab order. */
    tabIndex?: -1 | 0
    /** Palette text color for the playlist variant's closed state. */
    textColor?: string
    theme: ThemeColors
    variant: TracksListItemVariant
  }
>(
  (
    {
      focusable,
      isMenuOpen,
      nextFocusDown,
      nextFocusLeft,
      nextFocusRight,
      nextFocusUp,
      onFocus,
      onPress,
      stopFocusPropagation = false,
      tabIndex,
      textColor,
      theme,
      variant,
    },
    ref,
  ) => {
    const styles = createTracksListStyles(theme)
    const isPlaylist = variant === 'playlist'
    const closedColor = isPlaylist && textColor !== undefined ? textColor : theme.textMuted
    // An open menu tints the trigger primary in both variants; the playlist row
    // itself stays flat (no fill), so the dots are the only open-state cue.
    const color = isMenuOpen ? theme.primary : closedColor
    const size = isPlaylist ? PLAYLIST_DOTS_ICON_SIZE : DEFAULT_DOTS_ICON_SIZE
    const fadeStyle = useMenuTriggerFade(isMenuOpen)

    return (
      <Animated.View style={fadeStyle}>
        <IconButton
          ref={ref}
          onPress={onPress}
          tabIndex={tabIndex}
          focusable={focusable}
          nextFocusUp={nextFocusUp}
          style={styles.dotsButton}
          nextFocusDown={nextFocusDown}
          nextFocusLeft={nextFocusLeft}
          nextFocusRight={nextFocusRight}
          accessibilityLabel='Меню трека'
          Icon={<MaterialCommunityIcons size={size} color={color} name='dots-horizontal' />}
          onFocus={event => {
            if (stopFocusPropagation) event?.stopPropagation?.()
            onFocus?.(event)
          }}
        />
      </Animated.View>
    )
  },
)
TracksListMenuTrigger.displayName = 'TracksListMenuTrigger'
