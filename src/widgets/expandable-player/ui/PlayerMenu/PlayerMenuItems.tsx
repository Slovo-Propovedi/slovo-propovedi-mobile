import { useAtom } from '@reatom/npm-react'
import { Fragment, type ReactNode } from 'react'
import { OnboardingTarget } from 'features/onboarding'
import { sermonCachingEnabledAtom, type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaybackRate } from 'entities/player'
import { formatPlaybackRate } from 'shared/lib/player'
import { isOnlineAtom } from 'shared/model'
import { MenuGroupDivider, MenuPrimaryGrid } from 'shared/ui/menu'
import { useTheme } from 'shared/ui/theme'
import { getCacheActionIcon, getCacheActionLabel } from '../../lib/getCacheActionLabel'
import { buildPlayerMenuPrimaryActions } from './playerMenuPrimaryActions'
import { PlayerMenuRow } from './PlayerMenuRow'

const SOUND_SETTINGS_TEXT = 'Настройки звука'
const SPEED_TEXT = 'Скорость воспроизведения'

export const PlayerMenuItems = ({
  isCached,
  isFavorite,
  onAddToPlaylist,
  onClose,
  onDetails,
  onOpenSoundSettings,
  onRemoveFromPlaylist,
  onShare,
  onShowSpeed,
  onToggleCache,
  onToggleFavorite,
  rate,
  visualState,
}: {
  isCached?: boolean
  isFavorite?: boolean
  onAddToPlaylist?: () => void
  onClose?: () => void
  onDetails: () => void
  onOpenSoundSettings: () => void
  onRemoveFromPlaylist?: () => void
  onShare: () => void
  onShowSpeed: () => void
  onToggleCache: () => void
  onToggleFavorite?: () => void
  rate: PlaybackRate
  visualState: TrackCacheVisualState
}) => {
  const { currentTheme } = useTheme()
  const [isOnline] = useAtom(isOnlineAtom)
  const [isSermonCachingEnabled] = useAtom(sermonCachingEnabledAtom)
  // Stop/remove-from-queue actions must stay enabled; only the cloud branch
  // (starting a download) is disabled while offline.
  const isCacheDisabled = !isOnline && !isCached && visualState === 'cloud'
  const primaryActions = buildPlayerMenuPrimaryActions({
    isFavorite,
    onAddToPlaylist,
    onShare,
    onToggleFavorite,
  })

  const rows: ReactNode[] = [
    <OnboardingTarget key='details' id='player-fullscreen.menu-details'>
      <PlayerMenuRow
        title='Подробнее'
        onPress={onDetails}
        icon={{ name: 'information-circle-outline' }}
      />
    </OnboardingTarget>,
  ]
  // Caching off in settings: the offline action is meaningless, so the row
  // is not rendered at all.
  if (isSermonCachingEnabled)
    rows.push(
      <PlayerMenuRow
        key='cache'
        onPress={onToggleCache}
        disabled={isCacheDisabled}
        title={getCacheActionLabel(visualState, isCached ?? false)}
        icon={{ name: getCacheActionIcon(visualState, isCached ?? false) }}
      />,
    )
  rows.push(
    <OnboardingTarget key='speed' id='player-fullscreen.menu-speed'>
      <PlayerMenuRow
        title={SPEED_TEXT}
        onPress={onShowSpeed}
        accessibilityLabel={SPEED_TEXT}
        secondary={formatPlaybackRate(rate)}
        icon={{ name: 'speedometer-outline' }}
      />
    </OnboardingTarget>,
  )
  if (onRemoveFromPlaylist)
    rows.push(
      <PlayerMenuRow
        key='remove'
        onPress={onRemoveFromPlaylist}
        title='Удалить из текущего плейлиста и открыть в другом'
        icon={{ family: 'material-community', name: 'playlist-remove' }}
      />,
    )
  rows.push(
    <OnboardingTarget key='sound' id='player-fullscreen.menu-sound'>
      {/* Always the last row: drops its bottom padding so the painted
          container's vertical inset is the menu's bottom edge gap. */}
      <PlayerMenuRow
        isLast
        title={SOUND_SETTINGS_TEXT}
        onPress={onOpenSoundSettings}
        icon={{ name: 'volume-high-outline' }}
        accessibilityLabel={SOUND_SETTINGS_TEXT}
      />
    </OnboardingTarget>,
  )

  return (
    <>
      <MenuPrimaryGrid theme={currentTheme} actions={primaryActions} onClose={() => onClose?.()} />
      <MenuGroupDivider color={currentTheme.text} />
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 ? <MenuGroupDivider color={currentTheme.text} /> : null}
          {row}
        </Fragment>
      ))}
    </>
  )
}
