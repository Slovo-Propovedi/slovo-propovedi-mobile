import { Fragment } from 'react'
import { OnboardingTarget } from 'features/onboarding'
import { PLAYBACK_RATES, type PlaybackRate } from 'entities/player'
import { formatPlaybackRate } from 'shared/lib/player'
import { MenuGroupDivider } from 'shared/ui/menu'
import { useTheme } from 'shared/ui/theme'
import { PlayerMenuRow } from './PlayerMenuRow'

const BACK_LABEL = 'Назад'
const SPEED_TEXT = 'Скорость воспроизведения'

export const PlayerSpeedMenu = ({
  currentRate,
  onBack,
  onSelect,
}: {
  currentRate: PlaybackRate
  onBack: () => void
  onSelect: (rate: PlaybackRate) => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <OnboardingTarget id='player-fullscreen.speed-menu'>
      <PlayerMenuRow
        onPress={onBack}
        title={SPEED_TEXT}
        accessibilityLabel={BACK_LABEL}
        icon={{ name: 'chevron-back' }}
      />
      {PLAYBACK_RATES.map(rate => {
        const isActive = rate === currentRate
        return (
          <Fragment key={rate}>
            <MenuGroupDivider color={currentTheme.text} />
            <PlayerMenuRow
              highlighted={isActive}
              onPress={() => onSelect(rate)}
              title={formatPlaybackRate(rate)}
              accessibilityState={{ selected: isActive }}
              icon={isActive ? { name: 'checkmark' } : undefined}
              accessibilityLabel={`Скорость ${formatPlaybackRate(rate)}`}
            />
          </Fragment>
        )
      })}
    </OnboardingTarget>
  )
}
