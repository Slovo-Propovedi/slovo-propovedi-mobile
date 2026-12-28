import { LightTheme } from 'shared/ui/theme'
import { createCommonStyles, miniLayerStyle } from './commonStyles'

describe('player layers draw order', () => {
  test('orders the single glass substrate below pill content and the container root', () => {
    const styles = createCommonStyles(LightTheme)

    expect(styles.glassLayer.zIndex).toBeLessThan(miniLayerStyle.zIndex)
    expect(miniLayerStyle.zIndex).toBeLessThan(styles.container.zIndex)
  })

  test('container pins the transform origin to the top-left corner for the transform model', () => {
    const container = createCommonStyles(LightTheme).container

    expect(container.transformOrigin).toBe('top left')
    // The transform is applied per-frame by the animated container style; the
    // static style owns the clip and the origin only.
    expect(container).not.toHaveProperty('transform')
    expect(container.overflow).toBe('hidden')
    expect(container).not.toHaveProperty('borderRadius')
  })

  test('glass slot is a plain fullscreen host and the flight glass owns a screen-space rect', () => {
    const styles = createCommonStyles(LightTheme)

    expect(styles.glassLayer).not.toHaveProperty('transformOrigin')
    expect(styles.glassLayer).not.toHaveProperty('transform')
    expect(styles.glassLayer.position).toBe('absolute')
    expect(styles.blurGlassLayer.transformOrigin).toBe('top left')
    expect(styles.blurGlassLayer).not.toHaveProperty('transform')
    expect(styles.blurGlassLayer.overflow).toBe('hidden')
    expect(styles.flightGlassLayer).not.toHaveProperty('transformOrigin')
    expect(styles.flightGlassLayer).not.toHaveProperty('transform')
    expect(styles.flightGlassLayer.overflow).toBe('hidden')
  })

  test('mini pill layer carries no elevation', () => {
    // Android reorders elevation only within sibling groups; the pill's order is
    // carried by zIndex, not elevation.
    expect(miniLayerStyle).not.toHaveProperty('elevation')
  })

  test('recovery overlay draws above the tab-bar chrome via zIndex', () => {
    // The player root and the bar share the tabBar element's stacking context,
    // so its zIndex reorders it above the bar chrome (zIndex 10).
    expect(createCommonStyles(LightTheme).recoveryOverlay).toHaveProperty('zIndex', 20)
  })

  test('the tucked overlay drops below the tab-bar chrome', () => {
    // While the mini pill slides under the islands the player subtree must lose
    // to the tab bar (zIndex 10) so the search pill and ✕ cover it.
    expect(createCommonStyles(LightTheme).recoveryOverlayTucked).toHaveProperty('zIndex', 9)
    expect(createCommonStyles(LightTheme).recoveryOverlayTucked.zIndex).toBeLessThan(10)
  })

  test('recovery overlay carries no elevation', () => {
    // Elevation cannot carry the order (Android reorders it only within sibling
    // groups) and would re-project the player subtree; keep it off.
    expect(createCommonStyles(LightTheme).recoveryOverlay).not.toHaveProperty('elevation')
  })
})
