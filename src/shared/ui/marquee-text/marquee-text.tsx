import { memo } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { MarqueeMeasurerSlot } from './marquee-measurer-slot'
import { type MarqueeTextProps } from './marquee-text-props'
import { MarqueeTextRow } from './marquee-text-row'
import { MarqueeTextSkeleton } from './skeleton'
import { EdgeFadeContainer } from './text-edge-fade'
import { useMarqueeAnimation } from './useMarqueeAnimation'
import { useMarqueeContainerRef } from './useMarqueeContainerRef'
import { useMarqueeGesture } from './useMarqueeGesture'
import { useMarqueeMeasurement } from './useMarqueeMeasurement'

export const MarqueeText = memo(function MarqueeTextComponent({
  animatedTextStyle,
  autoStart = false,
  contentStyle,
  fadeEdge = false,
  followCycle,
  publishCycle,
  style,
  testID,
  text,
  textStyle,
  viewportWidth,
}: MarqueeTextProps) {
  const isWeb = Platform.OS === 'web'
  const didDrag = useSharedValue(false)
  const containerRef = useMarqueeContainerRef(didDrag)
  const {
    applyTextWidth,
    containerWidth,
    handleContainerFallbackLayout,
    handleContainerLayout,
    maxOffset,
    measurerAttempt,
    needsMarquee,
    needsRepeat,
    textWidth,
  } = useMarqueeMeasurement(text, viewportWidth)

  const { animatedStyle, clockPaused, marqueeArmed, startIdleMarquee, startX, translateX } =
    useMarqueeAnimation(
      containerWidth,
      textWidth,
      needsMarquee,
      text,
      autoStart,
      needsRepeat,
      publishCycle,
      followCycle,
    )

  const pan = useMarqueeGesture({
    clockPaused,
    didDrag,
    marqueeArmed,
    maxOffset,
    startIdleMarquee,
    startX,
    translateX,
  })

  if (!text) return null

  const row = (
    <MarqueeTextRow
      text={text}
      isWeb={isWeb}
      textStyle={textStyle}
      needsRepeat={needsRepeat}
      needsMarquee={needsMarquee}
      animatedStyle={animatedStyle}
      animatedTextStyle={animatedTextStyle}
    />
  )
  const content = contentStyle ? (
    <Animated.View style={[styles.content, contentStyle]}>{row}</Animated.View>
  ) : (
    row
  )

  // alignSelf:'stretch' overrides a parent's alignItems:'center'; without it the
  // container shrink-wraps to the row's explicit width (maxOffset=0, overflow).
  return (
    <EdgeFadeContainer
      testID={testID}
      enabled={fadeEdge}
      containerRef={containerRef}
      fading={fadeEdge && needsRepeat}
      onLayout={handleContainerLayout}
      fallbackOnLayout={handleContainerFallbackLayout}
      style={[{ alignSelf: 'stretch', overflow: 'hidden' }, style]}
    >
      {/* A follower only displays; scrubbing its leader-owned phase would desync. */}
      {followCycle ? content : <GestureDetector gesture={pan}>{content}</GestureDetector>}
      <MarqueeMeasurerSlot
        text={text}
        isWeb={isWeb}
        textStyle={textStyle}
        attempt={measurerAttempt}
        onTextWidth={applyTextWidth}
      />
    </EdgeFadeContainer>
  )
})

MarqueeText.displayName = 'MarqueeText'

Object.assign(MarqueeText, { Skeleton: MarqueeTextSkeleton })

const styles = StyleSheet.create({
  content: {
    alignSelf: 'stretch',
    transformOrigin: 'left top',
  },
})
