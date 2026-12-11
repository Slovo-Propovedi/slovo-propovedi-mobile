import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { SermonPlayerControls } from 'entities/player'
import { type createStyles } from '../ExpandablePlayer/styles'
import { playerLateralGutterEdge } from './playerLateralGutter'

/**
 * Transport row of the fullscreen player: only the prev/play/next trio. The row
 * keeps the doubled edge inset (one lateral gutter on top of the section
 * gutter), so the trio shares the same screen-edge distance as the actions row.
 * @param root0 - Row props.
 * @param root0.insets - Applied lateral safe-area insets.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.startSeek - Starts the long-press seek.
 * @param root0.stopSeek - Ends the long-press seek.
 * @param root0.styles - Fullscreen player styles.
 */
export const PlayerControlsRow = ({
  insets,
  startSeek,
  stopSeek,
  styles,
}: {
  insets: { left: number; right: number }
  startSeek: (direction: 'backward' | 'forward') => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
}) => (
  <View
    style={[
      styles.controlsRow,
      {
        paddingLeft: playerLateralGutterEdge(insets.left),
        paddingRight: playerLateralGutterEdge(insets.right),
      },
    ]}
  >
    <OnboardingTarget id='player-fullscreen.controls'>
      <SermonPlayerControls
        variant='fullscreen'
        onPressOutSeek={stopSeek}
        onLongPressSeek={startSeek}
      />
    </OnboardingTarget>
  </View>
)
