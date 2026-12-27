import { MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { getTransportHitSlop } from './getTransportHitSlop'

describe('getTransportHitSlop', () => {
  test('restores a 48dp screen target for the scaled compact play button', () => {
    const metrics = getTransportHitSlop(false)
    const restScale = 30 / PLAYER_SIZES.fullscreenPlaySize
    const buttonScreen = (PLAYER_SIZES.fullscreenPlaySize + 2 * metrics.buttonHitSlop) * restScale
    const layerScreen = (PLAYER_SIZES.fullscreenPlaySize + 2 * metrics.playLayerHitSlop) * restScale

    expect(buttonScreen).toBeCloseTo(MIN_TOUCH_TARGET, 9)
    expect(layerScreen).toBeCloseTo(MIN_TOUCH_TARGET, 9)
  })

  test('compensates the wide rest scales for all three slots', () => {
    const metrics = getTransportHitSlop(true)
    const playScale = 40 / PLAYER_SIZES.fullscreenPlaySize
    const sideScale = 28 / PLAYER_SIZES.fullscreenControlSize
    const playLayerScreen =
      (PLAYER_SIZES.fullscreenPlaySize + 2 * metrics.playLayerHitSlop) * playScale
    const sideWidthScreen =
      (PLAYER_SIZES.fullscreenControlSize + 2 * metrics.sideLayerHitSlop.left) * sideScale
    const sideHeightScreen =
      (PLAYER_SIZES.fullscreenPlaySize + 2 * metrics.sideLayerHitSlop.top) * sideScale

    expect(playLayerScreen).toBeCloseTo(MIN_TOUCH_TARGET, 9)
    expect(sideWidthScreen).toBeCloseTo(MIN_TOUCH_TARGET, 9)
    expect(sideHeightScreen).toBeCloseTo(MIN_TOUCH_TARGET, 9)
  })

  test('leaves the fullscreen-native side slot with only the width overflow compensation', () => {
    const metrics = getTransportHitSlop(false)

    expect(metrics.sideLayerHitSlop).toEqual({
      bottom: 0,
      left: expect.any(Number),
      right: expect.any(Number),
      top: 0,
    })
    expect(metrics.sideLayerHitSlop.left).toBeGreaterThan(0)
  })
})
