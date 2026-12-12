import { StyleSheet, type TextStyle } from 'react-native'
import { FONT_SIZES, PLAYER_SIZES } from 'shared/ui/theme'
import { expandedControlsStyles } from './expandedControlsStyles'
import { favoriteButtonStyles } from './favoriteButtonStyles'

const fontSizeOf = (key: keyof typeof expandedControlsStyles) =>
  (StyleSheet.flatten(expandedControlsStyles[key]) as TextStyle | undefined)?.fontSize

// Deliberate optical compensation for the wide three-dot menu glyph.
const MENU_ICON_OPTICAL_SIZE = 21

describe('fullscreen control icon sizes', () => {
  test('every non-transport control shares one uniform, enlarged glyph size', () => {
    const uniformSize = PLAYER_SIZES.fullscreenSecondaryIconSize

    expect(fontSizeOf('controlIcon')).toBe(uniformSize)
    expect(fontSizeOf('stopAllIcon')).toBe(uniformSize)
    expect(uniformSize).toBeGreaterThan(FONT_SIZES.xxl)
  })

  test('keeps the transport trio one tier above the uniform controls', () => {
    expect(PLAYER_SIZES.fullscreenControlSize).toBeGreaterThan(
      PLAYER_SIZES.fullscreenSecondaryIconSize,
    )
    expect(PLAYER_SIZES.fullscreenPlaySize).toBeGreaterThan(PLAYER_SIZES.fullscreenControlSize)
  })

  test('renders the three-dot menu glyph optically smaller than the uniform size', () => {
    // The wide/heavy three-dot glyph reads larger than single-glyph icons, so
    // it is a deliberate optical exception, not a drift.
    expect(fontSizeOf('menuIcon')).toBe(MENU_ICON_OPTICAL_SIZE)
    expect(MENU_ICON_OPTICAL_SIZE).toBeLessThan(PLAYER_SIZES.fullscreenSecondaryIconSize)
  })

  test('pins the remaining action glyphs to the one uniform size', () => {
    const uniformSize = PLAYER_SIZES.fullscreenSecondaryIconSize

    expect(fontSizeOf('controlIcon')).toBe(uniformSize)
    expect(fontSizeOf('stopAllIcon')).toBe(uniformSize)
    expect((StyleSheet.flatten(favoriteButtonStyles.icon) as TextStyle | undefined)?.fontSize).toBe(
      uniformSize,
    )
    // The repeat toggle's default is the same constant (pinned in its own test).
  })
})
