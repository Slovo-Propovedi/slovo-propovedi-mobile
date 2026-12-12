import { StyleSheet, type TextStyle } from 'react-native'
import { FONT_SIZES, PLAYER_SIZES } from 'shared/ui/theme'
import { expandedControlsStyles } from './expandedControlsStyles'

const fontSizeOf = (key: keyof typeof expandedControlsStyles) =>
  (StyleSheet.flatten(expandedControlsStyles[key]) as TextStyle | undefined)?.fontSize

describe('fullscreen control icon sizes', () => {
  test('every non-transport control shares one uniform, enlarged glyph size', () => {
    const uniformSize = PLAYER_SIZES.fullscreenSecondaryIconSize

    expect(fontSizeOf('controlIcon')).toBe(uniformSize)
    expect(fontSizeOf('menuIcon')).toBe(uniformSize)
    expect(fontSizeOf('stopAllIcon')).toBe(uniformSize)
    expect(uniformSize).toBeGreaterThan(FONT_SIZES.xxl)
  })

  test('keeps the transport trio one tier above the uniform controls', () => {
    expect(PLAYER_SIZES.fullscreenControlSize).toBeGreaterThan(
      PLAYER_SIZES.fullscreenSecondaryIconSize,
    )
    expect(PLAYER_SIZES.fullscreenPlaySize).toBeGreaterThan(PLAYER_SIZES.fullscreenControlSize)
  })

  test('leaves the excluded collapse chevron untouched', () => {
    expect(fontSizeOf('closeIcon')).toBe(FONT_SIZES.xxl * 0.8)
  })
})
