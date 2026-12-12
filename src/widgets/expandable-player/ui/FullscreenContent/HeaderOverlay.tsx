import { useAtom } from '@reatom/npm-react'
import { View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { HelpHeaderButton } from 'features/onboarding'
import { toursDisabledAtom } from 'shared/model'
import { PlayerControlChip } from 'shared/ui/player-control-chip/PlayerControlChip'
import { COLORS, PLAYER_SIZES } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import { headerControlTop, HELP_BUTTON_RIGHT_OFFSET } from './expandedControlsStyles'
import { GRABBER_TOP_OFFSET } from './grabberStyles'
import { StopAllCachingButton } from './StopAllCachingButton'

// The close chevron is gone: collapse is driven by the surface-wide pan
// (ContainerView), the hardware-back cascade and Escape. The header keeps the
// help/tours button, the stop-all control and a purely visual grabber.
export const HeaderOverlay = ({
  insets,
  style,
  styles,
}: {
  insets: { left: number; right: number; top: number }
  /** Staged collapse opacity of the whole header group. */
  style?: AnimatedStyle<ViewStyle>
  styles: ReturnType<typeof createStyles>
}) => {
  const insetsTop = headerControlTop(insets.top)
  const [toursDisabled] = useAtom(toursDisabledAtom)

  return (
    <Animated.View pointerEvents='box-none' style={[styles.headerGroup, style]}>
      <View style={[styles.grabberAnchor, { top: insets.top + GRABBER_TOP_OFFSET }]}>
        <View style={styles.grabber} />
      </View>
      <View
        style={[
          styles.helpButton,
          { right: insets.right + HELP_BUTTON_RIGHT_OFFSET, top: insetsTop },
        ]}
      >
        <PlayerControlChip variant='favorite' visible={!toursDisabled}>
          <HelpHeaderButton
            scope='player'
            tintColor={COLORS.white}
            iconSize={PLAYER_SIZES.fullscreenSecondaryIconSize}
          />
        </PlayerControlChip>
      </View>
      <StopAllCachingButton styles={styles} insets={insets} />
    </Animated.View>
  )
}
