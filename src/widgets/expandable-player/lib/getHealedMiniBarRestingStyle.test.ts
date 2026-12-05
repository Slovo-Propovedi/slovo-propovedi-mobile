import { PixelRatio } from 'react-native'
import {
  getHealedMiniBarRestingStyle,
  MINI_BAR_RESTING_HEAL_DP,
} from './getHealedMiniBarRestingStyle'
import { getMiniBarStyle } from './getMiniBarStyle'

const SETTLED_INPUT = {
  barProgress: 1,
  contentWidth: 400,
  fullScreenHeight: 800,
  screenWidth: 400,
  tabBarHeight: 98,
  wideBottomInset: 0,
}
const RAW_WIDTH = getMiniBarStyle(SETTLED_INPUT).width

describe('getHealedMiniBarRestingStyle', () => {
  test('nudges the collapsed pose wider and the expanded pose narrower', () => {
    expect(getHealedMiniBarRestingStyle(SETTLED_INPUT, true).width).toBe(
      RAW_WIDTH + MINI_BAR_RESTING_HEAL_DP,
    )
    expect(getHealedMiniBarRestingStyle(SETTLED_INPUT, false).width).toBe(
      RAW_WIDTH - MINI_BAR_RESTING_HEAL_DP,
    )
  })

  test('moves the width by at least one physical pixel, density-safely', () => {
    // Yoga rounds layouts to the device pixel grid: the heal only defeats the
    // no-diff skip when the committed width lands on a different pixel. The
    // old 0.01dp offset was ~0.03px at 2.75x and rounded away.
    const physicalPixels = MINI_BAR_RESTING_HEAL_DP * PixelRatio.get()

    expect(physicalPixels).toBeGreaterThanOrEqual(1)
    // Still sub-visual: no more than a couple of physical pixels.
    expect(physicalPixels).toBeLessThan(2)
  })

  test('keeps the restatement bounded and the other geometry untouched', () => {
    const { width, ...geometry } = getHealedMiniBarRestingStyle(SETTLED_INPUT, true)
    const { width: _rawWidth, ...rawGeometry } = getMiniBarStyle(SETTLED_INPUT)

    expect(Math.abs(width - RAW_WIDTH)).toBeCloseTo(MINI_BAR_RESTING_HEAL_DP, 10)
    expect(geometry).toEqual(rawGeometry)
  })
})
