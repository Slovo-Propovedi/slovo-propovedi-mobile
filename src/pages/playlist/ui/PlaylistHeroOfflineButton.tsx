import { MaterialCommunityIcons } from '@expo/vector-icons'
import { type FocusEvent } from 'react-native'
import { HeroGlassButton } from './HeroGlassButton'
import { HEADER_ICON_SIZE } from './styles'

// Side circles reuse the header island glyph size so both read as one icon system.
const ICON_SIZE = HEADER_ICON_SIZE
const ADD_OFFLINE_LABEL = 'Добавить все в офлайн'
const STOP_OFFLINE_LABEL = 'Остановить добавление в офлайн'
const CACHED_LABEL = 'Все проповеди в офлайне'

/**
 * Offline-download hero circle: cloud while idle, stop-circle while caching and
 * check-circle once fully cached, mirroring the header menu icons. The offline
 * state and handlers come from `usePlaylistOfflineMenu`, so both stay in sync.
 * @param props - Offline state, handlers, glass tone and optional list Down route.
 * @param props.allCached - Whether every sermon is already cached.
 * @param props.iconColor - Glass glyph color.
 * @param props.isCaching - Whether a cache run is in progress.
 * @param props.isDisabled - Whether the add-all action is unavailable.
 * @param props.isLight - Active theme, selecting the shared glass fill and rim.
 * @param props.nextFocusDown - Native view id Down should focus.
 * @param props.nextFocusUp - Native view id Up should focus.
 * @param props.onFocus - Reports the focused button so the page can scroll it into view.
 * @param props.onPressAdd - Starts caching every sermon.
 * @param props.onPressStop - Stops the active cache run.
 */
export const PlaylistHeroOfflineButton = ({
  allCached,
  iconColor,
  isCaching,
  isDisabled,
  isLight,
  nextFocusDown,
  nextFocusUp,
  onFocus,
  onPressAdd,
  onPressStop,
}: {
  allCached: boolean
  iconColor: string
  isCaching: boolean
  isDisabled: boolean
  isLight: boolean
  nextFocusDown?: number
  nextFocusUp?: number
  onFocus?: (event: FocusEvent) => void
  onPressAdd: () => void
  onPressStop: () => void
}) => {
  if (isCaching)
    return (
      <HeroGlassButton
        isLight={isLight}
        onFocus={onFocus}
        onPress={onPressStop}
        nextFocusUp={nextFocusUp}
        nextFocusDown={nextFocusDown}
        accessibilityLabel={STOP_OFFLINE_LABEL}
      >
        <MaterialCommunityIcons size={ICON_SIZE} color={iconColor} name='stop-circle-outline' />
      </HeroGlassButton>
    )

  return (
    <HeroGlassButton
      isLight={isLight}
      onFocus={onFocus}
      onPress={onPressAdd}
      disabled={isDisabled}
      nextFocusUp={nextFocusUp}
      nextFocusDown={nextFocusDown}
      accessibilityLabel={allCached ? CACHED_LABEL : ADD_OFFLINE_LABEL}
    >
      <MaterialCommunityIcons
        size={ICON_SIZE}
        color={iconColor}
        name={allCached ? 'check-circle-outline' : 'cloud-download'}
      />
    </HeroGlassButton>
  )
}
