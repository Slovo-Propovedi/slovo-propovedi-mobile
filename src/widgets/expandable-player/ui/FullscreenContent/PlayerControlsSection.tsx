import Animated, { useSharedValue } from 'react-native-reanimated'
import { useBarBottomPadding } from 'shared/ui/layout'
import { useWideQueueSlideStyles } from '../../model/useWideQueueSlideStyles'
import { PlayerControlsContent } from './PlayerControlsContent'
import { type PlayerControlsSectionProps } from './PlayerControlsSection.types'
import { playerLateralGutter } from './playerLateralGutter'
import { useExpandInverseScaleStyle } from './useExpandInverseScaleStyle'

export const PlayerControlsSection = (props: PlayerControlsSectionProps) => {
  const { insets, isWide = false, morphProgress, progress, styles } = props
  const bottomPadding = useBarBottomPadding()
  const gutter = playerLateralGutter(insets)
  // Vertical-only inverse: the bottom block keeps its natural height anchored
  // to the bottom edge of the current sheet box, while its width stays the
  // sheet's current width (no inverse-x — width-bound exactly as before).
  const compensationStyle = useExpandInverseScaleStyle(progress, { x: false })
  const fallbackMorphProgress = useSharedValue(0)
  const { composition, contentShiftStyle } = useWideQueueSlideStyles({
    isWide,
    morphProgress: morphProgress ?? fallbackMorphProgress,
  })

  return (
    <Animated.View
      pointerEvents='box-none'
      style={[
        styles.bottomContentContainer,
        {
          paddingBottom: bottomPadding,
          paddingLeft: isWide ? 0 : gutter.left,
          paddingRight: isWide ? 0 : gutter.right,
        },
        isWide && { alignSelf: 'center', width: composition.width, zIndex: 300 },
        compensationStyle,
      ]}
    >
      <PlayerControlsContent {...props} contentShiftStyle={contentShiftStyle} />
    </Animated.View>
  )
}
