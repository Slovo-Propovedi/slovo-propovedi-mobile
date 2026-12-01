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

  test('keeps the restatement sub-pixel and the other geometry untouched', () => {
    const { width, ...geometry } = getHealedMiniBarRestingStyle(SETTLED_INPUT, true)
    const { width: _rawWidth, ...rawGeometry } = getMiniBarStyle(SETTLED_INPUT)

    expect(Math.abs(width - RAW_WIDTH)).toBeLessThan(0.5)
    expect(geometry).toEqual(rawGeometry)
  })
})
