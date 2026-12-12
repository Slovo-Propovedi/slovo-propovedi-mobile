import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { SermonPlayerControls } from 'entities/player'
import { type createStyles } from '../ExpandablePlayer/styles'

/**
 * Transport row of the fullscreen player: only the prev/play/next trio. The
 * section owns the single lateral gutter, so the row adds no horizontal padding
 * and its slots share the same content box as the actions row below.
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
}) => (
  <View style={styles.controlsRow}>
    <OnboardingTarget id='player-fullscreen.controls'>
      <SermonPlayerControls
        variant='fullscreen'
        onPressOutSeek={stopSeek}
        onLongPressSeek={startSeek}
      />
    </OnboardingTarget>
  </View>
)
