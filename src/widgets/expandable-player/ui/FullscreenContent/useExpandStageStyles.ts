import { useMemo } from 'react'
import { useWindowDimensions, type ViewStyle } from 'react-native'
import {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { PLAYER_SIZES } from 'shared/ui/theme'
import {
  getExpandSecondaryOpacity,
  getExpandTitlePose,
  getExpandTransportPose,
} from '../../lib/expandStages'
import {
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_WIDE_ARTWORK_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from '../ExpandablePlayer/miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_TRACK_INFO_INSET,
  MINI_WIDE_TRANSPORT_WIDTH,
} from '../ExpandablePlayer/miniWideStyles'
import { getFullscreenArtworkSize } from './expandedLayoutStyles'
import { type ExpandStaging, useExpandStaging } from './expandStagingContext'
import { getFullscreenMiddleArea } from './useFullscreenCollapseStyles'

const getMiniArtworkCenterX = (isWideLayout: boolean): number =>
  isWideLayout
    ? MINI_CONTENT_SIDE_INSET +
      MINI_WIDE_ACTION_BOX_SIZE +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_TRANSPORT_WIDTH +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_ACTION_BOX_SIZE +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_TRACK_INFO_INSET +
      MINI_WIDE_ARTWORK_SIZE / 2
    : MINI_CONTENT_SIDE_INSET + MINI_ARTWORK_SIZE / 2

/**
 * Derives the staged expand state from the window geometry: the artwork starts
 * on the real mini-artwork slot and lands on the fullscreen cover slot; all
 * stage poses then run over the single expand progress.
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param isSettled - Whether the expand flight has settled.
 */
export const useExpandStagingValue = (
  progress: SharedValue<number>,
  isSettled: boolean,
): ExpandStaging => {
  const { fontScale, height, width } = useWindowDimensions()
  const bottomPadding = useBarBottomPadding()
  const isWideLayout = useIsWideLayout()
  const reducedMotion = useReducedMotion()
  const middleArea = getFullscreenMiddleArea({ height, width }, bottomPadding, fontScale)
  const artworkSize = getFullscreenArtworkSize(width)
  const miniSize = isWideLayout ? MINI_WIDE_ARTWORK_SIZE : MINI_ARTWORK_SIZE
  const pillHeight = isWideLayout
    ? PLAYER_SIZES.wideMiniPlayerHeight
    : PLAYER_SIZES.miniPlayerHeight
  const miniCenterX = getMiniArtworkCenterX(isWideLayout)

  const artworkStart = useMemo(
    () => ({
      scale: artworkSize > 0 ? miniSize / artworkSize : 1,
      translateX: miniCenterX - width / 2,
      translateY: pillHeight / 2 - middleArea.height / 2,
    }),
    [artworkSize, middleArea.height, miniCenterX, miniSize, pillHeight, width],
  )

  return useMemo(
    () => ({ artworkStart, isSettled, progress, reducedMotion }),
    [artworkStart, isSettled, progress, reducedMotion],
  )
}

/**
 * Fade + scale + lift of the title block during the staged expand.
 */
export const useExpandTitleStyle = (): AnimatedStyle<ViewStyle> => {
  const staging = useExpandStaging()

  return useAnimatedStyle(() => {
    if (!staging) return {}
    const pose = getExpandTitlePose(staging.progress.value, staging.reducedMotion)

    return {
      opacity: pose.opacity,
      transform: [{ translateY: pose.translateY }, { scale: pose.scale }],
    }
  })
}

/**
 * Fade + scale + shift of the transport row during the staged expand.
 */
export const useExpandTransportStyle = (): AnimatedStyle<ViewStyle> => {
  const staging = useExpandStaging()

  return useAnimatedStyle(() => {
    if (!staging) return {}
    const pose = getExpandTransportPose(staging.progress.value, staging.reducedMotion)

    return {
      opacity: pose.opacity,
      transform: [{ translateY: pose.translateY }, { scale: pose.scale }],
    }
  })
}

/**
 * Quick opacity reveal of the remaining controls after the lead elements land.
 */
export const useExpandSecondaryStyle = (): AnimatedStyle<ViewStyle> => {
  const staging = useExpandStaging()

  return useAnimatedStyle(() => ({
    opacity: staging ? getExpandSecondaryOpacity(staging.progress.value, staging.reducedMotion) : 1,
  }))
}
