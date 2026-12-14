import { useCallback, useEffect, useRef } from 'react'
import { View, type ViewInstance } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { SermonPlayerControls } from 'entities/player'
import { requestWebFocus } from 'shared/lib/focus-visibility'
import { type createStyles } from '../ExpandablePlayer/styles'
import { useFullscreenTvInitialFocus } from './fullscreenTvFocusContext'

/**
 * Transport row of the fullscreen player: only the prev/play/next trio. The
 * section owns the single lateral gutter, so the row adds no horizontal padding
 * and its slots share the same content box as the actions row below. On TV and
 * desktop web it owns the one-shot play/pause initial focus claim of the opened
 * player: TV via `hasTVPreferredFocus`, web via a programmatic DOM focus.
 * @param root0 - Row props.
 * @param root0.startSeek - Starts the long-press seek.
 * @param root0.stopSeek - Ends the long-press seek.
 * @param root0.styles - Fullscreen player styles.
 */
export const PlayerControlsRow = ({
  startSeek,
  stopSeek,
  styles,
}: {
  startSeek: (direction: 'backward' | 'forward') => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
}) => {
  const { claimsInitialFocus, mode, releaseInitialFocus } = useFullscreenTvInitialFocus()
  const playNodeRef = useRef<null | ViewInstance>(null)
  const setPlayNodeRef = useCallback((node: null | ViewInstance) => {
    playNodeRef.current = node
  }, [])

  useEffect(() => {
    if (!claimsInitialFocus || mode !== 'web') return

    requestWebFocus(playNodeRef.current)
  }, [claimsInitialFocus, mode])

  const focusSlots =
    mode === 'none'
      ? undefined
      : {
          play: {
            hasTVPreferredFocus: mode === 'tv' && claimsInitialFocus,
            onFocus: releaseInitialFocus,
            ref: setPlayNodeRef,
          },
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
