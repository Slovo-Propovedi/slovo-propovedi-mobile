import { View } from 'react-native'
import { useBarBottomPadding } from 'shared/ui/layout'
import { PlayerControlsContent } from './PlayerControlsContent'
import { type PlayerControlsSectionProps } from './PlayerControlsSection.types'
import { playerLateralGutter } from './playerLateralGutter'

export const PlayerControlsSection = (props: PlayerControlsSectionProps) => {
  const { insets, styles } = props
  const bottomPadding = useBarBottomPadding()
  const gutter = playerLateralGutter(insets)

  return (
    <View
      style={[
        styles.bottomContentContainer,
        {
          paddingBottom: bottomPadding,
          paddingLeft: gutter.left,
          paddingRight: gutter.right,
        },
      ]}
    >
      <PlayerControlsContent {...props} />
    </View>
  )
}
