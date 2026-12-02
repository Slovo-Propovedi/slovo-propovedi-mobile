import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { type ReactNode, type Ref } from 'react'
import { StyleSheet, type ViewInstance, type ViewProps } from 'react-native'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { SLIDER_REST_INSET } from 'shared/ui'
import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'
import { DarkTheme, LightTheme } from 'shared/ui/theme'
import { PlaylistBackIsland } from './PlaylistBackIsland'

const mockUseTheme = jest.fn()
const mockBackButton = jest.fn()

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: () => mockUseTheme() }
})

// Native header subviews start with the toolbar's / navigation bar's own ~16dp
// inset; the island only adds the difference to the content gutter.
const HEADER_NATIVE_INSET = 16
const EXPECTED_MARGIN = SLIDER_REST_INSET - HEADER_NATIVE_INSET
const BACK_ICON_SIZE = 28

const mockGlassPill = jest.fn()

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { forwardRef } = jest.requireActual('react')
  const { View: MockView } = jest.requireActual('react-native')

  return {
    ...actual,
    GlassPill: forwardRef(
      (
        props: {
          children?: ReactNode
          onLayout?: ViewProps['onLayout']
          style?: unknown
          testID?: string
        },
        ref: Ref<ViewInstance>,
      ) => {
        mockGlassPill(props)

        return (
          <MockView ref={ref} style={props.style} testID={props.testID} onLayout={props.onLayout}>
            {props.children}
          </MockView>
        )
      },
    ),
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

  test('is a strict circle the size of the expanded mini player', async () => {
    mockMeasureInWindow({
      height: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
      width: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
      x: HEADER_NATIVE_INSET,
      y: 0,
    })

    const { getByTestId } = await render(<PlaylistBackIsland isLight />)

    const host = getByTestId('playlist-back-island')

    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      height: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
      width: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
    })
    expect(mockGlassPill).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, shape: 'circle' }),
    )
    // `undefined` inherits the provider target exactly like the tab bar; the
    // island lives outside the page's BlurTargetView, so it must not opt out.
    expect(mockGlassPill.mock.calls[0][0]).not.toHaveProperty('blurTarget')

    await fireEvent(host, 'layout', {
      nativeEvent: {
        layout: {
          height: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
          width: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
          x: 0,
          y: 0,
        },
      },
    })

    await waitFor(() => {
      expect(StyleSheet.flatten(getByTestId('playlist-back-island').props.style)).toMatchObject({
        marginLeft: EXPECTED_MARGIN,
      })
    })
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
    })
  })

  test('grows the chevron one step inside the same 48 dp touch target', async () => {
    await render(<PlaylistBackIsland isLight={false} />)

    expect(mockBackButton).toHaveBeenLastCalledWith(
      expect.objectContaining({ iconSize: BACK_ICON_SIZE }),
    )
  })
})
