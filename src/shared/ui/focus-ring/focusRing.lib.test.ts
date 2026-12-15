import { RADIUSES } from '../theme/themed'
import { getFocusRingRadius } from './focusRing.lib'

describe('getFocusRingRadius', () => {
  test('uses half the shorter side for a circular control', () => {
    expect(getFocusRingRadius({ borderRadius: RADIUSES.round, height: 48, width: 48 })).toBe(24)
  })

  test('uses half the height for a pill control', () => {
    expect(getFocusRingRadius({ borderRadius: RADIUSES.round, height: 40, width: 160 })).toBe(20)
  })

  test('keeps an explicit rectangular radius', () => {
    expect(getFocusRingRadius({ borderRadius: 12, height: 80, width: 160 })).toBe(12)
  })

  test('falls back to the rectangular radius when dimensions are unknown', () => {
    expect(getFocusRingRadius({ borderRadius: RADIUSES.round })).toBe(RADIUSES.round)
  })

  test('reads the radius of a style function resolved with its neutral state', () => {
    expect(
      getFocusRingRadius(() => ({ borderRadius: RADIUSES.round, height: 48, width: 48 })),
    ).toBe(24)
  })
})
