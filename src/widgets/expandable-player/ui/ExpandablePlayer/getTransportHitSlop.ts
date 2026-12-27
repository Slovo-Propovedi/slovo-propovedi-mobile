import { PLAYER_TRANSPORT_SLOTS } from 'shared/ui/layout'
import { MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { MINI_PLAY_GLYPH_SIZE } from './miniStyles'
import { MINI_WIDE_PLAY_GLYPH_SIZE, WIDE_SKIP_GLYPH_SIZE } from './miniWideStyles'

interface TransportHitSlopMetrics {
  buttonHitSlop: number
  playLayerHitSlop: number
  sideLayerHitSlop: { bottom: number; left: number; right: number; top: number }
}

const hitSlopForBox = (localBox: number, restScale: number): number =>
  Math.max(0, (MIN_TOUCH_TARGET / restScale - localBox) / 2)

/**
 * Touch-target compensation for the persistent transport: at a rest where the
 * slot is visually scaled down, local hitSlop restores the ≥48dp screen target.
 * The container transform scales the local hit area, so the compensation is
 * computed per layout from the same glyph ratios the flight pose uses.
 * @param isWideLayout - Whether the wide pill rest applies.
 */
export const getTransportHitSlop = (isWideLayout: boolean): TransportHitSlopMetrics => {
  const playScale =
    (isWideLayout ? MINI_WIDE_PLAY_GLYPH_SIZE : MINI_PLAY_GLYPH_SIZE) /
    PLAYER_SIZES.fullscreenPlaySize
  const sideScale = isWideLayout ? WIDE_SKIP_GLYPH_SIZE / PLAYER_SIZES.fullscreenControlSize : 1
  const playBox = PLAYER_TRANSPORT_SLOTS.center.size
  const sideWidth = PLAYER_TRANSPORT_SLOTS.side.size
  const buttonBox = Math.max(PLAYER_SIZES.fullscreenPlaySize, MIN_TOUCH_TARGET)
  const sideHorizontal = hitSlopForBox(sideWidth, sideScale)
  const sideVertical = hitSlopForBox(buttonBox, sideScale)

  return {
    buttonHitSlop: hitSlopForBox(buttonBox, playScale),
    playLayerHitSlop: hitSlopForBox(playBox, playScale),
    sideLayerHitSlop: {
      bottom: sideVertical,
      left: sideHorizontal,
      right: sideHorizontal,
      top: sideVertical,
    },
  }
}
