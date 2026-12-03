import { render } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { SLIDER_REST_INSET } from 'shared/ui'
import { TAB_BAR_ISLAND_HEIGHT } from 'shared/ui/layout'
import { DarkTheme, LightTheme } from 'shared/ui/theme'
import { PlaylistBackIsland } from './PlaylistBackIsland'

const mockUseTheme = jest.fn()
const mockBackButton = jest.fn()

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: () => mockUseTheme() }
})

// The native header already pads its subviews by ~16dp on both platforms; the
// island only adds the difference to the content gutter, statically.
const HEADER_NATIVE_INSET = 16
const EXPECTED_MARGIN = SLIDER_REST_INSET - HEADER_NATIVE_INSET
const BACK_ICON_SIZE = 32

const mockGlassPill = jest.fn()

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View: MockView } = jest.requireActual('react-native')

  return {
    ...actual,
    GlassPill: (props: { children?: ReactNode; style?: unknown; testID?: string }) => {
      mockGlassPill(props)

      return (
        <MockView style={props.style} testID={props.testID}>
          {props.children}
        </MockView>
      )
    },
  }
})

jest.mock('expo-router', () => ({
  usePathname: () => '/listen',
}))

jest.mock('widgets/sub-screen-header-back', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    HeaderBackButton: (props: { iconSize?: number; tintColor?: string }) => {
      mockBackButton(props)

      return <MockText testID='back-chevron'>back</MockText>
    },
  }
})

describe('<PlaylistBackIsland>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('is a strict circle at the collapsed bar-line size, shifted by the static gutter', async () => {
    const { getByTestId } = await render(<PlaylistBackIsland isLight />)

    const host = getByTestId('playlist-back-island')

    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      height: TAB_BAR_ISLAND_HEIGHT,
      marginLeft: EXPECTED_MARGIN,
      width: TAB_BAR_ISLAND_HEIGHT,
    })
    expect(mockGlassPill).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, shape: 'circle' }),
    )
    // `undefined` inherits the provider target exactly like the tab bar; the
    // island lives outside the page's BlurTargetView, so it must not opt out.
    expect(mockGlassPill.mock.calls[0][0]).not.toHaveProperty('blurTarget')
    expect(getByTestId('back-chevron')).toHaveTextContent('back')
  })

  test('tints the chevron from the theme, not the artwork palette', async () => {
    mockUseTheme.mockReturnValue({ currentTheme: LightTheme, isLight: true })
    await render(<PlaylistBackIsland isLight />)

    expect(mockBackButton).toHaveBeenLastCalledWith(
      expect.objectContaining({ tintColor: LightTheme.text }),
    )

    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
    await render(<PlaylistBackIsland isLight={false} />)

    expect(mockBackButton).toHaveBeenLastCalledWith(
      expect.objectContaining({ tintColor: DarkTheme.text }),
    )
  })

  test('centers the chevron inside the circle, compensating its native offset', async () => {
    const { getByTestId } = await render(<PlaylistBackIsland isLight={false} />)

    expect(StyleSheet.flatten(getByTestId('playlist-back-icon-box').props.style)).toMatchObject({
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 8,
      // Measured on device at 440 dpi: the glyph's ink mass sits ~1 px right of
      // the circle centre at icon 32, so the wrapper nudges it back optically.
      transform: [{ translateX: -0.4 }],
    })
  })

  test('grows the chevron one step inside the same 48 dp touch target', async () => {
    await render(<PlaylistBackIsland isLight={false} />)

    expect(mockBackButton).toHaveBeenLastCalledWith(
      expect.objectContaining({ iconSize: BACK_ICON_SIZE }),
    )
  })
})
