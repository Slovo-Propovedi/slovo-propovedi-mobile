import { Entypo } from '@expo/vector-icons'
import { View, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { type AnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { HelpHeaderButton } from 'features/onboarding'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import {
  CLOSE_BUTTON_LEFT_OFFSET,
  headerControlTop,
  HELP_BUTTON_RIGHT_OFFSET,
} from './expandedControlsStyles'
import { NextSermonPlate } from './NextSermonPlate'
import { StopAllCachingButton } from './StopAllCachingButton'

export const HeaderOverlay = ({
  closePlaylistOnSwipe,
  collapseOnPan,
  collapseOnTap,
  currentAudioId,
  hasNextSermon,
  insets,
  nextSermonTitle,
  scrollHide,
  style,
  styles,
}: {
  closePlaylistOnSwipe: () => void
  collapseOnPan: () => void
  collapseOnTap: () => void
  currentAudioId: string
  hasNextSermon: boolean
  insets: { left: number; right: number; top: number }
  nextSermonTitle: string | undefined
  /** Scroll-driven hide of the whole band in list mode (opacity pose + touch gate). */
  scrollHide?: { isHidden: boolean; style: AnimatedStyle<ViewStyle> }
  /** Staged collapse opacity of the whole header group. */
  style?: AnimatedStyle<ViewStyle>
  styles: ReturnType<typeof createStyles>
}) => {
  const isPanActive = useSharedValue(false)
  const insetsTop = headerControlTop(insets.top)

  const markPanActive = () => {
    isPanActive.value = true
  }

  const markPanInactive = () => {
    isPanActive.value = false
  }

  const closePanGesture = Gesture.Pan()
    .activeOffsetY(15)
    .hitSlop(4)
    .onStart(() => {
      'worklet'
      scheduleOnRN(markPanActive)
      scheduleOnRN(closePlaylistOnSwipe)
    })
    .onEnd(event => {
      'worklet'
      if (event.velocityY > 300 || event.translationY > 100) scheduleOnRN(collapseOnPan)
      scheduleOnRN(markPanInactive)
    })
    .onFinalize(() => {
      'worklet'
      scheduleOnRN(markPanInactive)
    })

  return (
    <Animated.View
      style={[styles.headerGroup, scrollHide?.style]}
      pointerEvents={scrollHide?.isHidden ? 'none' : 'box-none'}
    >
      <Animated.View pointerEvents='box-none' style={[styles.headerGroup, style]}>
        <GestureDetector gesture={closePanGesture}>
          <IconButton
            accessibilityLabel='Свернуть плеер'
            Icon={<Entypo name='chevron-down' style={styles.closeIcon} />}
            style={[
              styles.closeButton,
              { left: insets.left + CLOSE_BUTTON_LEFT_OFFSET, top: insetsTop },
            ]}
            onPress={() => {
              // Pan activation marks the shared value; onPress checks it so a pointer-up after a
              // drag never collapses the player (web RNGH does not cancel Pressable press)
              if (isPanActive.value) return
              collapseOnTap()
            }}
          />
        </GestureDetector>
        {hasNextSermon && nextSermonTitle && (
          <NextSermonPlate
            styles={styles}
            insets={insets}
            currentAudioId={currentAudioId}
            nextSermonTitle={nextSermonTitle}
          />
        )}
        <View
          style={[
            styles.helpButton,
            { right: insets.right + HELP_BUTTON_RIGHT_OFFSET, top: insetsTop },
          ]}
        >
          <HelpHeaderButton scope='player' tintColor={COLORS.white} />
        </View>
        <StopAllCachingButton styles={styles} insets={insets} />
      </Animated.View>
    </Animated.View>
  )
}
