import Animated from 'react-native-reanimated'
import { useBarBottomPadding } from 'shared/ui/layout'
import { PlayerControlsContent } from './PlayerControlsContent'
import { type PlayerControlsSectionProps } from './PlayerControlsSection.types'
import { playerLateralGutter } from './playerLateralGutter'
import { useExpandInverseScaleStyle } from './useExpandInverseScaleStyle'

export const PlayerControlsSection = (props: PlayerControlsSectionProps) => {
  const { insets, progress, styles } = props
  const bottomPadding = useBarBottomPadding()
  const gutter = playerLateralGutter(insets)
  // Vertical-only inverse: the bottom block keeps its natural height anchored
  // to the bottom edge of the current sheet box, while its width stays the
  // sheet's current width (no inverse-x — width-bound exactly as before).
  const compensationStyle = useExpandInverseScaleStyle(progress, { x: false })

  return (
    <Animated.View
      pointerEvents='box-none'
      style={[
        styles.bottomContentContainer,
        {
          paddingBottom: bottomPadding,
          paddingLeft: gutter.left,
          paddingRight: gutter.right,
        },
        compensationStyle,
      ]}
    >
      <PlayerControlsContent {...props} />
    </Animated.View>
  )
}
