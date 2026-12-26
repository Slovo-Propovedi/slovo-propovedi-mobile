import { Ionicons } from '@expo/vector-icons'
import { useAtom } from '@reatom/npm-react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { HelpHeaderButton, OnboardingTarget } from 'features/onboarding'
import { type DpadFocusTarget, useNonTouchPlatform } from 'shared/lib/tv'
import { toursDisabledAtom } from 'shared/model'
import { IconButton } from 'shared/ui/icon-button'
import { PlayerControlChip } from 'shared/ui/player-control-chip/PlayerControlChip'
import { COLORS, INDENTS, PLAYER_SIZES } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import {
  COLLAPSE_BUTTON_LEFT_OFFSET,
  headerControlTop,
  HELP_BUTTON_RIGHT_OFFSET,
} from './expandedControlsStyles'
import { useExpandFocusInert } from './expandStagingContext'
import { GRABBER_TOP_OFFSET } from './grabberStyles'
import { HeaderClusterLayer } from './HeaderClusterLayer'
import { StopAllCachingButton } from './StopAllCachingButton'
import { useExpandSecondaryStyle } from './useExpandStageStyles'

const COLLAPSE_PLAYER_LABEL = 'Свернуть плеер'

// The close chevron is gone: collapse is driven by the surface-wide pan
// (ContainerView), the hardware-back cascade and Escape. The header keeps the
// help/tours button, the stop-all control and a purely visual grabber.
export const HeaderOverlay = ({
  collapseFocus,
  helpFocus,
  insets,
  onCollapse,
  progress,
  style,
  styles,
}: {
  collapseFocus?: DpadFocusTarget
  helpFocus?: DpadFocusTarget
  insets: { left: number; right: number; top: number }
  /** Collapses the player through the shared layer cascade (chevron-down). */
  onCollapse: () => void
  /** Expand/collapse progress driving the cluster compensation. */
  progress: SharedValue<number>
  /** Staged collapse opacity of the whole header group. */
  style?: AnimatedStyle<ViewStyle>
  styles: ReturnType<typeof createStyles>
}) => {
  const insetsTop = headerControlTop(insets.top)
  const [toursDisabled] = useAtom(toursDisabledAtom)
  const { ref: collapseRef, ...collapseFocusProps } = collapseFocus ?? {}
  const isNonTouch = useNonTouchPlatform()
  const secondaryStyle = useExpandSecondaryStyle()
  const inertProps = useExpandFocusInert()

  return (
    <Animated.View {...inertProps} pointerEvents='box-none' style={[styles.headerGroup, style]}>
      <Animated.View pointerEvents='box-none' style={[StyleSheet.absoluteFill, secondaryStyle]}>
        <HeaderClusterLayer origin='center' progress={progress}>
          <View style={[styles.grabberAnchor, { top: insets.top + GRABBER_TOP_OFFSET }]}>
            <View style={styles.grabber} />
          </View>
        </HeaderClusterLayer>
        <HeaderClusterLayer origin='left' progress={progress}>
          {isNonTouch && (
            <View
              style={[
                styles.collapseButton,
                { left: insets.left + COLLAPSE_BUTTON_LEFT_OFFSET, top: insetsTop },
              ]}
            >
              <PlayerControlChip variant='favorite'>
                <OnboardingTarget id='player-fullscreen.collapse'>
                  <IconButton
                    ref={collapseRef}
                    {...collapseFocusProps}
                    onPress={onCollapse}
                    hitSlop={INDENTS.low}
                    accessibilityLabel={COLLAPSE_PLAYER_LABEL}
                    Icon={
                      <Ionicons
                        name='chevron-down'
                        color={COLORS.white}
                        size={PLAYER_SIZES.fullscreenSecondaryIconSize}
                      />
                    }
                  />
                </OnboardingTarget>
              </PlayerControlChip>
            </View>
          )}
        </HeaderClusterLayer>
        <HeaderClusterLayer origin='right' progress={progress}>
          <View
            style={[
              styles.helpButton,
              { right: insets.right + HELP_BUTTON_RIGHT_OFFSET, top: insetsTop },
            ]}
          >
            <PlayerControlChip variant='favorite' visible={!toursDisabled}>
              <HelpHeaderButton
                scope='player'
                dpadFocus={helpFocus}
                tintColor={COLORS.white}
                iconSize={PLAYER_SIZES.fullscreenSecondaryIconSize}
              />
            </PlayerControlChip>
          </View>
          <StopAllCachingButton styles={styles} insets={insets} />
        </HeaderClusterLayer>
      </Animated.View>
    </Animated.View>
  )
}
