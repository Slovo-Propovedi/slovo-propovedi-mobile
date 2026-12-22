import { render } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { PAGE_HEADER_ATTRIBUTE } from 'shared/lib/dom/pageHeader'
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
const BACK_ICON_SIZE = 36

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

  test('marks the back island as the page header block for the sticky chip clamp', async () => {
    await render(<PlaylistBackIsland isLight />)

    const props = mockGlassPill.mock.calls.at(-1)?.[0] as
      { ref?: (node: unknown) => void } | undefined
    const attributes: Record<string, string> = {}
    props?.ref?.({
      setAttribute: (name: string, value: string) => {
        attributes[name] = value
      },
    })

    expect(attributes[PAGE_HEADER_ATTRIBUTE]).toBe('true')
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
      // Measured on device at 440 dpi: at glyph 36 the ink mass sits ~1.7 px
      // (≈0.6 dp) left of the circle centre, a touch left as requested.
      transform: [{ translateX: -0.8 }],
    })
  })

  test('grows the chevron one step inside the same 48 dp touch target', async () => {
    await render(<PlaylistBackIsland isLight={false} />)

    expect(mockBackButton).toHaveBeenLastCalledWith(
      expect.objectContaining({ iconSize: BACK_ICON_SIZE }),
    )
  })
})
