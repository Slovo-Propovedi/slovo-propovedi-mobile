import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { SermonPlayerControls } from 'entities/player'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { usePlayerFocusTarget } from '../../lib/usePlayerFocusTarget'
import { type createStyles } from '../ExpandablePlayer/styles'
import { useFullscreenTvInitialFocus } from './fullscreenTvFocusContext'

/**
 * Transport row of the fullscreen player: only the prev/play/next trio. The
 * section owns the single lateral gutter, so the row adds no horizontal padding
 * and its slots share the same content box as the actions row below. On TV it
 * owns the one-shot play/pause initial focus claim of the opened player;
 * desktop web and touch platforms never claim autofocus.
 * @param root0 - Row props.
 * @param root0.controlFocus - Native focus targets of the transport controls.
 * @param root0.controlFocus.next - Focus target of the next button.
 * @param root0.controlFocus.play - Focus target of the play/pause button.
 * @param root0.controlFocus.prev - Focus target of the prev button.
 * @param root0.startSeek - Starts the long-press seek.
 * @param root0.stopSeek - Ends the long-press seek.
 * @param root0.styles - Fullscreen player styles.
 */
export const PlayerControlsRow = ({
  controlFocus,
  startSeek,
  stopSeek,
  styles,
}: {
  controlFocus?: { next?: DpadFocusTarget; play?: DpadFocusTarget; prev?: DpadFocusTarget }
  startSeek: (direction: 'backward' | 'forward') => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
}) => {
  const { claimsInitialFocus, mode, releaseInitialFocus } = useFullscreenTvInitialFocus()
  const playChain = controlFocus?.play
  const playFocusRef = usePlayerFocusTarget('playPause', playChain?.ref)
  const hasPlaySlots = mode !== 'none' || controlFocus !== undefined
  const playFocus: DpadFocusTarget | undefined = hasPlaySlots
    ? {
        ...playChain,
        hasTVPreferredFocus: mode === 'none' ? undefined : claimsInitialFocus,
        onFocus: event => {
          playChain?.onFocus?.(event)
          releaseInitialFocus()
        },
        ref: playFocusRef,
      }
    : undefined
  const focusSlots =
    mode === 'none' && controlFocus === undefined
      ? undefined
      : {
          next: controlFocus?.next,
          play: playFocus,
          prev: controlFocus?.prev,
        }

  return (
    <View style={styles.controlsRow}>
      <OnboardingTarget id='player-fullscreen.controls'>
        <SermonPlayerControls
          variant='fullscreen'
          focusSlots={focusSlots}
          onPressOutSeek={stopSeek}
          onLongPressSeek={startSeek}
        />
      </OnboardingTarget>
    </View>
  )
}
