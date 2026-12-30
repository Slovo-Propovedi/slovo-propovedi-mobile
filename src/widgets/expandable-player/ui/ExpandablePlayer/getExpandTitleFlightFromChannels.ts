import { getIsWideLayoutSync } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { getTrackTextHeight, MINI_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { type ExpandTitleFlight, type ExpandTitleRect } from './expandTitlePose'
import { getExpandTitleFullRect } from './getExpandTitleFullRect'
import { getMiniContentRightInset } from './getMiniContentRightInset'
import {
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_EXPANDED_TRANSPORT_RIGHT_INSET,
  MINI_WIDE_ARTWORK_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from './miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_TRACK_INFO_INSET,
  MINI_WIDE_TRANSPORT_WIDTH,
} from './miniWideStyles'

interface MiniPill {
  height: number
  left: number
  top: number
  width: number
}

const getCompactMiniRect = (channels: ExpandFlightGeometry, pill: MiniPill): ExpandTitleRect => {
  'worklet'
  const paddingRight = getMiniContentRightInset(channels.barProgress.value)
  const expandWidth = channels.nonTouch ? MINI_ARTWORK_SIZE + INDENTS.lowest : 0
  const innerWidth = pill.width - MINI_CONTENT_SIDE_INSET - paddingRight
  const trackInfoWidth = Math.max(0, innerWidth - MINI_ARTWORK_SIZE - expandWidth)
  const height = getTrackTextHeight(MINI_TRACK_FONT_SIZE, channels.fontScaleShared.value)

  return {
    height,
    left: pill.left + MINI_CONTENT_SIDE_INSET + MINI_ARTWORK_SIZE + INDENTS.low,
    top: pill.top + (pill.height - height) / 2,
    width: Math.max(0, trackInfoWidth - MINI_ARTWORK_SIZE - INDENTS.low * 2),
  }
}

const getWideMiniRect = (channels: ExpandFlightGeometry, pill: MiniPill): ExpandTitleRect => {
  'worklet'
  const rightCount = channels.nonTouch ? 4 : 3
  const rightClusterWidth =
    MINI_WIDE_ARTWORK_SIZE * rightCount + MINI_WIDE_CONTROL_GAP * (rightCount - 1)
  const transportClusterWidth =
    MINI_WIDE_ACTION_BOX_SIZE * 2 + MINI_WIDE_TRANSPORT_WIDTH + MINI_WIDE_CONTROL_GAP * 2
  const innerWidth = pill.width - MINI_CONTENT_SIDE_INSET - MINI_EXPANDED_TRANSPORT_RIGHT_INSET
  const trackInfoWidth = Math.max(
    0,
    innerWidth -
      transportClusterWidth -
      rightClusterWidth -
      MINI_WIDE_CONTROL_GAP * 2 -
      MINI_WIDE_TRACK_INFO_INSET,
  )
  const height = getTrackTextHeight(MINI_TRACK_FONT_SIZE, channels.fontScaleShared.value)

  return {
    height,
    left:
      pill.left +
      MINI_CONTENT_SIDE_INSET +
      transportClusterWidth +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_TRACK_INFO_INSET +
      MINI_WIDE_ARTWORK_SIZE +
      INDENTS.low,
    top: pill.top + (pill.height - height) / 2,
    width: Math.max(0, trackInfoWidth - MINI_WIDE_ARTWORK_SIZE - INDENTS.low * 2),
  }
}

/**
 * Derives the title rest slot and fullscreen slot from the shared flight
 * channels. Worklet-safe.
 * @param channels - Shared pre-paint flight geometry channels.
 */
export const getExpandTitleFlightFromChannels = (
  channels: ExpandFlightGeometry,
): ExpandTitleFlight => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const fontScale = channels.fontScaleShared.value
  const wideBottomInset = channels.wideBottomInsetShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, channels.forceWide)
  const fullRect = getExpandTitleFullRect({
    fontScale,
    fullScreenHeight,
    insetsLeft: channels.leftInsetShared.value,
    insetsRight: channels.rightInsetShared.value,
    insetsTop: channels.topInsetShared.value,
    screenWidth,
    wide: isWideLayout,
    wideBottomInset,
  })
  const pill = getMiniPlayerGeometry({
    barProgress: isWideLayout ? 0 : channels.barProgress.value,
    contentWidth: channels.contentWidthShared.value,
    fullScreenHeight,
    isWideLayout,
    screenWidth,
    tabBarHeight: channels.tabBarHeightShared.value,
    wideBottomInset,
  })

  return {
    containerLeft: pill.left,
    containerTop: pill.top,
    fullRect,
    miniRect: isWideLayout ? getWideMiniRect(channels, pill) : getCompactMiniRect(channels, pill),
  }
}
