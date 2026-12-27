import { getIsWideLayoutSync } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { type ExpandTransportFlight, type ExpandTransportSlot } from './expandTransportFlight.types'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getFullscreenTransportGeometry } from './getFullscreenTransportGeometry'
import {
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_EXPANDED_TRANSPORT_RIGHT_INSET,
  MINI_PLAY_GLYPH_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from './miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_PLAY_GLYPH_SIZE,
  WIDE_SKIP_GLYPH_SIZE,
} from './miniWideStyles'

interface MiniPill {
  height: number
  left: number
  top: number
  width: number
}

const compactMiniPose = (
  channels: ExpandFlightGeometry,
  pill: MiniPill,
): ExpandTransportFlight['mini'] => {
  'worklet'
  const collapsed = channels.barProgress.value >= 0.5
  const paddingRight = collapsed ? MINI_CONTENT_SIDE_INSET : MINI_EXPANDED_TRANSPORT_RIGHT_INSET
  const expandWidth = channels.nonTouch ? MINI_ARTWORK_SIZE + INDENTS.lowest : 0
  const centerX = pill.left + pill.width - paddingRight - expandWidth - MINI_ARTWORK_SIZE / 2
  const centerY = pill.top + pill.height / 2
  const play: ExpandTransportSlot = {
    centerX,
    centerY,
    scale: MINI_PLAY_GLYPH_SIZE / PLAYER_SIZES.fullscreenPlaySize,
  }
  const side: ExpandTransportSlot = { centerX, centerY, scale: 1 }

  return { next: side, play, prev: side }
}

const wideMiniPose = (pill: MiniPill): ExpandTransportFlight['mini'] => {
  'worklet'
  const controlsLeft =
    pill.left + MINI_CONTENT_SIDE_INSET + MINI_WIDE_ACTION_BOX_SIZE + MINI_WIDE_CONTROL_GAP
  const centerY = pill.top + pill.height / 2
  const step = MIN_TOUCH_TARGET
  const play: ExpandTransportSlot = {
    centerX: controlsLeft + step * 1.5,
    centerY,
    scale: MINI_WIDE_PLAY_GLYPH_SIZE / PLAYER_SIZES.fullscreenPlaySize,
  }
  const sideScale = WIDE_SKIP_GLYPH_SIZE / PLAYER_SIZES.fullscreenControlSize

  return {
    next: { centerX: controlsLeft + step * 2.5, centerY, scale: sideScale },
    play,
    prev: { centerX: controlsLeft + step * 0.5, centerY, scale: sideScale },
  }
}

/**
 * Derives the persistent transport flight from the shared pre-paint channels:
 * the mini pill transport slot (compact play or wide trio), the fullscreen
 * transport row slot and the title flight the wait point is solved against.
 * Worklet-safe.
 * @param channels - Shared pre-paint flight geometry channels.
 */
export const getExpandTransportFlightFromChannels = (
  channels: ExpandFlightGeometry,
): ExpandTransportFlight => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const wideBottomInset = channels.wideBottomInsetShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, channels.forceWide)
  const pill = getMiniPlayerGeometry({
    barProgress: isWideLayout ? 0 : channels.barProgress.value,
    contentWidth: channels.contentWidthShared.value,
    fullScreenHeight,
    isWideLayout,
    screenWidth,
    tabBarHeight: channels.tabBarHeightShared.value,
    wideBottomInset,
  })
  const fullscreen = getFullscreenTransportGeometry({
    bottomInset: wideBottomInset,
    fullScreenHeight,
    insetsLeft: channels.leftInsetShared.value,
    insetsRight: channels.rightInsetShared.value,
    screenWidth,
  })

  return {
    full: {
      next: {
        centerX: fullscreen.centerX + fullscreen.sideOffset,
        centerY: fullscreen.playCenterY,
        scale: 1,
      },
      play: { centerX: fullscreen.centerX, centerY: fullscreen.playCenterY, scale: 1 },
      prev: {
        centerX: fullscreen.centerX - fullscreen.sideOffset,
        centerY: fullscreen.playCenterY,
        scale: 1,
      },
    },
    mini: isWideLayout ? wideMiniPose(pill) : compactMiniPose(channels, pill),
    title: getExpandTitleFlightFromChannels(channels),
    wide: isWideLayout,
  }
}
