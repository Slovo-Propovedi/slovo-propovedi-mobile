import { screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { GLASS } from '../glass/glass'
import { MENU_CORNER_RADIUS } from './menuConstants'
import { MenuGlassBody } from './MenuGlassBody'

const WEB_GLASS_TEST_ID = 'menu-glass-web'
const TINT_TEST_ID = 'menu-glass-tint'
const SOLID_TEST_ID = 'menu-glass-solid'

describe('<MenuGlassBody>', () => {
  const originalOs = Platform.OS
  const originalCss = (globalThis as { CSS?: unknown }).CSS

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs })
    ;(globalThis as { CSS?: unknown }).CSS = originalCss
    jest.restoreAllMocks()
  })

  test('renders web glass with backdrop-filter when supported', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' })
    ;(globalThis as { CSS?: unknown }).CSS = {
      supports: (prop: string) => prop === 'backdrop-filter' || prop === '-webkit-backdrop-filter',
    }
    await renderWithProviders(<MenuGlassBody />)

    const glass = screen.getByTestId(WEB_GLASS_TEST_ID)
    expect(StyleSheet.flatten(glass.props.style)).toMatchObject({
      backdropFilter: GLASS.web.backdropFilter,
      WebkitBackdropFilter: GLASS.web.backdropFilter,
    })
    expect(screen.queryByTestId(TINT_TEST_ID)).toBeNull()
    expect(screen.queryByTestId(SOLID_TEST_ID)).toBeNull()
  })

  test('web glass rim follows the animated corner radius so the clip never cuts it', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' })
    ;(globalThis as { CSS?: unknown }).CSS = {
      supports: (prop: string) => prop === 'backdrop-filter' || prop === '-webkit-backdrop-filter',
    }
    const radiusStyle = {
      borderBottomLeftRadius: MENU_CORNER_RADIUS,
      borderBottomRightRadius: MENU_CORNER_RADIUS,
      borderTopLeftRadius: MENU_CORNER_RADIUS,
      borderTopRightRadius: MENU_CORNER_RADIUS,
    }
    await renderWithProviders(<MenuGlassBody radiusStyle={radiusStyle} />)

    const glass = screen.getByTestId(WEB_GLASS_TEST_ID)
    expect(StyleSheet.flatten(glass.props.style)).toMatchObject({
      borderRadius: MENU_CORNER_RADIUS,
      borderWidth: 1,
      ...radiusStyle,
    })
  })

  test('falls back to translucent tint on web when backdrop-filter is unsupported', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' })
    ;(globalThis as { CSS?: unknown }).CSS = { supports: () => false }
    await renderWithProviders(<MenuGlassBody />)

    expect(screen.getByTestId(TINT_TEST_ID)).toBeTruthy()
    expect(screen.queryByTestId(WEB_GLASS_TEST_ID)).toBeNull()
  })

  test('renders solid opaque surface on TV (no blur)', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' })
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    await renderWithProviders(<MenuGlassBody />)

    expect(screen.getByTestId(SOLID_TEST_ID)).toBeTruthy()
    expect(screen.queryByTestId(TINT_TEST_ID)).toBeNull()
    expect(screen.queryByTestId(WEB_GLASS_TEST_ID)).toBeNull()
  })

  test('renders blur+tint layers on native (non-TV)', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' })
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    await renderWithProviders(<MenuGlassBody />)

    expect(screen.getByTestId(TINT_TEST_ID)).toBeTruthy()
    expect(screen.queryByTestId(WEB_GLASS_TEST_ID)).toBeNull()
    // BlurView renders as a View in tests; presence of tint proves native path.
  })
})
