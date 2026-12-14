import { type ReactNode } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { clampPullTranslation } from '../lib/searchPillStretch'

/**
 * One scroll-content block translated by the pull. The hero, the sermon rows
 * (with their separators) and the empty message all read the same `contentPull`,
 * so they move as one and never slide under each other while the search pill is
 * revealed. The reserve clamp keeps a frozen pose inside the cover's cropped top
 * reserve even after a rotation shrinks it; a transform leaves layout and scroll
 * offsets untouched.
 * @param root0 - Block props.
 * @param root0.children - Content translated as one block.
 * @param root0.contentPull - Downward content translation driven by the pull.
 * @param root0.onLayout - Optional layout measurement for the hero wrapper.
 * @param root0.reserveHeight - Cover top reserve: the translation ceiling.
 */
export const PlaylistPullBlock = ({
  children,
  contentPull,
  onLayout,
  reserveHeight,
}: {
  children: ReactNode
  contentPull: SharedValue<number>
  onLayout?: (event: LayoutChangeEvent) => void
  reserveHeight: number
}) => {
  const pullStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: clampPullTranslation(contentPull.value, reserveHeight) }],
  }))

  return (
    <Animated.View style={pullStyle} onLayout={onLayout}>
      {children}
    </Animated.View>
  )
}
