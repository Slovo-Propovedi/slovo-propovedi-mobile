import { screen } from '@testing-library/react-native'
import { type ComponentProps } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { BlurTargetContext } from '../glass/blurTargetContext'
import { type BlurTargetRef } from '../glass/blurTargets'
import {
  getGlassBorder,
  getGlassFill,
  getGlassWash,
  getWebGlassBorder,
  getWebGlassFill,
  GLASS,
} from '../glass/glass'
import { LightTheme } from '../theme/constants'
import { MENU_CORNER_RADIUS } from './menuConstants'
import { MenuGlassBody } from './MenuGlassBody'

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')

  return { LinearGradient: (props: Record<string, unknown>) => <View {...props} /> }
})

// Deterministic light-theme reading of the ambient theme for the glass recipe.
jest.mock('../theme/ThemeContext/useTheme', () => {
  const { LightTheme: Theme } = jest.requireActual('../theme/constants')

  return { useTheme: () => ({ currentTheme: Theme, isLight: true, themeMode: 'light' }) }
})

const SOLID_TEST_ID = 'menu-glass-solid'
const OLD_TINT_OPACITY = 0.72
const PAGE_TARGET: BlurTargetRef = { current: null }
const originalOs = Platform.OS
const originalVersion = Platform.Version

const setPlatform = (os: 'android' | 'ios' | 'web', { isTV = false } = {}) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os })
  jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(isTV)
}

interface Node {
  props: Record<string, unknown>
}
const flat = (node?: Node) => StyleSheet.flatten(node?.props.style as never)
const findAll = (predicate: (node: Node) => boolean) =>
  screen.root?.queryAll(predicate as never) ?? []
const findGlassSheets = () => findAll(node => flat(node)?.backdropFilter != null)
const findBlur = () => findAll(node => node.props.intensity === GLASS.blur.intensity)
const findSheen = () => findAll(node => node.props.colors === GLASS.android.sheen.colors)
const findFill = (color: string) => findAll(node => flat(node)?.backgroundColor === color)
const findRim = () =>
  findAll(node => flat(node)?.borderColor === getGlassBorder(true) && flat(node)?.borderWidth === 1)
const findClip = () => findAll(node => flat(node)?.overflow === 'hidden')

const renderGlass = async (
  props: ComponentProps<typeof MenuGlassBody> = {},
  withPageTarget = false,
) =>
  renderWithProviders(<MenuGlassBody {...props} />, {
    AdditionalWrapper: withPageTarget
      ? ({ children }) => (
          <BlurTargetContext.Provider value={PAGE_TARGET}>{children}</BlurTargetContext.Provider>
        )
      : undefined,
  })

describe('<MenuGlassBody>', () => {
  const originalCss = (globalThis as { CSS?: unknown }).CSS

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs })
    Object.defineProperty(Platform, 'Version', { configurable: true, value: originalVersion })
    ;(globalThis as { CSS?: unknown }).CSS = originalCss
    jest.restoreAllMocks()
  })

  test('web renders the shared GlassSurface recipe: sheet, wash and sheen', async () => {
    setPlatform('web')
    await renderGlass()

    expect(findGlassSheets()).toHaveLength(1)
    expect(flat(findGlassSheets()[0])).toMatchObject({
      backdropFilter: GLASS.web.backdropFilter,
      backgroundColor: getWebGlassFill(true),
      borderColor: getWebGlassBorder(true),
      borderRadius: MENU_CORNER_RADIUS,
      borderWidth: 1,
      WebkitBackdropFilter: GLASS.web.backdropFilter,
    })
    expect(findFill(getGlassWash(true))).toHaveLength(1)
    expect(findSheen()).toHaveLength(1)
    expect(findAll(node => flat(node)?.opacity === OLD_TINT_OPACITY)).toHaveLength(0)
  })

  test('web glass and its clip follow the animated corner radius', async () => {
    setPlatform('web')
    const radiusStyle = {
      borderBottomLeftRadius: MENU_CORNER_RADIUS,
      borderBottomRightRadius: MENU_CORNER_RADIUS,
      borderTopLeftRadius: MENU_CORNER_RADIUS,
      borderTopRightRadius: MENU_CORNER_RADIUS,
    }
    await renderGlass({ radiusStyle })

    expect(flat(findGlassSheets()[0])).toMatchObject({
      borderRadius: MENU_CORNER_RADIUS,
      borderWidth: 1,
      ...radiusStyle,
    })
    expect(flat(findClip()[0])).toMatchObject({
      borderRadius: MENU_CORNER_RADIUS,
      overflow: 'hidden',
      ...radiusStyle,
    })
  })

  test('web keeps the shared glass sheet when CSS.supports is unavailable', async () => {
    setPlatform('web')
    ;(globalThis as { CSS?: unknown }).CSS = { supports: () => false }
    await renderGlass()

    expect(findGlassSheets()).toHaveLength(1)
  })

  test('iOS delegates to GlassSurface native stack: blur, fill, wash, rim and sheen', async () => {
    setPlatform('ios')
    await renderGlass()

    expect(findBlur()).toHaveLength(1)
    expect(findFill(getGlassFill(true))).toHaveLength(1)
    expect(findFill(getGlassWash(true))).toHaveLength(1)
    expect(findRim()).toHaveLength(1)
    expect(findSheen()).toHaveLength(1)
    expect(findAll(node => flat(node)?.opacity === OLD_TINT_OPACITY)).toHaveLength(0)
  })

  test('android never blurs the page target published above it', async () => {
    setPlatform('android')
    Object.defineProperty(Platform, 'Version', { configurable: true, value: 35 })
    await renderGlass({}, true)

    const blur = findBlur()[0]

    expect(blur?.props.blurMethod).toBe('none')
    expect(blur?.props.blurTarget).toBeUndefined()
  })

  test('renders solid opaque surface on TV (no blur)', async () => {
    setPlatform('android', { isTV: true })
    await renderGlass()

    expect(flat(screen.getByTestId(SOLID_TEST_ID))).toMatchObject({
      backgroundColor: LightTheme.surface,
    })
    expect(findGlassSheets()).toHaveLength(0)
    expect(findBlur()).toHaveLength(0)
    expect(findSheen()).toHaveLength(0)
  })
})
