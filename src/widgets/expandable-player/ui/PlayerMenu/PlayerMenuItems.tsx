import { useAtom } from '@reatom/npm-react'
import { OnboardingTarget } from 'features/onboarding'
import { sermonCachingEnabledAtom, type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaybackRate } from 'entities/player'
import { formatPlaybackRate } from 'shared/lib/player'
import { isOnlineAtom } from 'shared/model'
import { getCacheActionIcon, getCacheActionLabel } from '../../lib/getCacheActionLabel'
import { PlayerMenuRow } from './PlayerMenuRow'

const SOUND_SETTINGS_TEXT = 'Настройки звука'
const SHARE_TEXT = 'Поделиться проповедью'
const SPEED_TEXT = 'Скорость воспроизведения'

export const PlayerMenuItems = ({
  isCached,
  onDetails,
  onOpenSoundSettings,
  onRemoveFromPlaylist,
  onShare,
  onShowSpeed,
  onToggleCache,
  rate,
  visualState,
}: {
  isCached?: boolean
  onDetails: () => void
  onOpenSoundSettings: () => void
  onRemoveFromPlaylist?: () => void
  onShare: () => void
  onShowSpeed: () => void
  onToggleCache: () => void
  rate: PlaybackRate
  visualState: TrackCacheVisualState
}) => {
  const [isOnline] = useAtom(isOnlineAtom)
  const [isSermonCachingEnabled] = useAtom(sermonCachingEnabledAtom)
  // Stop/remove-from-queue actions must stay enabled; only the cloud branch
  // (starting a download) is disabled while offline.
  const isCacheDisabled = !isOnline && !isCached && visualState === 'cloud'

  return (
    <>
      <OnboardingTarget id='player-fullscreen.menu-details'>
        <PlayerMenuRow
          title='Подробнее'
          onPress={onDetails}
          icon={{ name: 'information-circle-outline' }}
        />
      </OnboardingTarget>
      {/* Caching off in settings: the offline action is meaningless, so the
          row is not rendered at all. */}
      {isSermonCachingEnabled && (
        <PlayerMenuRow
          onPress={onToggleCache}
          disabled={isCacheDisabled}
          title={getCacheActionLabel(visualState, isCached ?? false)}
          icon={{ name: getCacheActionIcon(visualState, isCached ?? false) }}
        />
      )}
      <OnboardingTarget id='player-fullscreen.menu-speed'>
        <PlayerMenuRow
          title={SPEED_TEXT}
          onPress={onShowSpeed}
          accessibilityLabel={SPEED_TEXT}
          secondary={formatPlaybackRate(rate)}
          icon={{ name: 'speedometer-outline' }}
        />
      </OnboardingTarget>
      {onRemoveFromPlaylist && (
        <PlayerMenuRow
          onPress={onRemoveFromPlaylist}
          title='Удалить из текущего плейлиста и открыть в другом'
          icon={{ family: 'material-community', name: 'playlist-remove' }}
        />
      )}
      <OnboardingTarget id='player-fullscreen.menu-sound'>
        <PlayerMenuRow
          title={SOUND_SETTINGS_TEXT}
          onPress={onOpenSoundSettings}
          icon={{ name: 'volume-high-outline' }}
          accessibilityLabel={SOUND_SETTINGS_TEXT}
        />
      </OnboardingTarget>
      <OnboardingTarget id='player-fullscreen.menu-share'>
        <PlayerMenuRow onPress={onShare} title={SHARE_TEXT} icon={{ name: 'share-outline' }} />
      </OnboardingTarget>
    </>
  )
}
