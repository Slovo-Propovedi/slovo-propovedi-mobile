import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { type ReactNode, type Ref } from 'react'
import { StyleSheet, type ViewInstance, type ViewProps } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { SLIDER_REST_INSET } from 'shared/ui'
import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'
import { DarkTheme, LightTheme } from 'shared/ui/theme'
import { PlaylistActionsIsland } from './PlaylistActionsIsland'

const mockUseTheme = jest.fn()
const mockHelpRow = jest.fn()
const mockHeaderMenu = jest.fn()
const mockShareButton = jest.fn()

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: () => mockUseTheme() }
})

const HEADER_NATIVE_INSET = 16
const EXPECTED_MARGIN = SLIDER_REST_INSET - HEADER_NATIVE_INSET
const ISLAND_WIDTH = 100
const mockWindowWidth = 390
const MEASURED_X = mockWindowWidth - HEADER_NATIVE_INSET - ISLAND_WIDTH

const mockGlassPill = jest.fn()

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: 844, width: mockWindowWidth }),
}))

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

jest.mock('features/onboarding', () => ({
  OnboardingHelpRow: ({
    children,
    iconSize,
    tintColor,
  }: {
    children: ReactNode
    iconSize?: number
    tintColor?: string
  }) => {
    mockHelpRow({ iconSize, tintColor })

    return <>{children}</>
  },
}))

jest.mock('./PlaylistHeaderMenu', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistHeaderMenu: (props: { beforeMenu?: ReactNode; iconColor?: string }) => {
      mockHeaderMenu({ iconColor: props.iconColor })

      return (
        <>
          <MockText>menu</MockText>
          {props.beforeMenu}
        </>
      )
    },
  }
})

jest.mock('./PlaylistShareButton', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistShareButton: (props: { iconColor?: string }) => {
      mockShareButton(props)

      return <MockText>share</MockText>
    },
  }
})

const PLAYLIST: PlaylistData = {
  artwork: null,
  description: '',
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

describe('<PlaylistActionsIsland>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps the capsule shape, the expanded height and the header inset gutter', async () => {
    mockMeasureInWindow({
      height: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
      width: ISLAND_WIDTH,
      x: MEASURED_X,
      y: 0,
    })

    const { getByTestId } = await render(
      <PlaylistActionsIsland
        isLight
        tracksData={[]}
        playlist={PLAYLIST}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    const host = getByTestId('playlist-actions-island')

    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      flexDirection: 'row',
      height: TAB_BAR_ISLAND_HEIGHT_EXPANDED,
    })
    expect(mockGlassPill).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, shape: 'capsule' }),
    )
    expect(mockGlassPill.mock.calls[0][0]).not.toHaveProperty('blurTarget')

    await fireEvent(host, 'layout', {
      nativeEvent: {
        layout: { height: TAB_BAR_ISLAND_HEIGHT_EXPANDED, width: ISLAND_WIDTH, x: 0, y: 0 },
      },
    })

    await waitFor(() => {
      expect(StyleSheet.flatten(getByTestId('playlist-actions-island').props.style)).toMatchObject({
        marginRight: EXPECTED_MARGIN,
      })
    })
  })

  test('tints every capsule icon from the active theme, not the artwork palette', async () => {
    mockUseTheme.mockReturnValue({ currentTheme: LightTheme, isLight: true })
    await render(
      <PlaylistActionsIsland
        isLight
        tracksData={[]}
        playlist={PLAYLIST}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    expect(mockHelpRow).toHaveBeenCalledWith({ iconSize: 26, tintColor: LightTheme.text })
    expect(mockHeaderMenu).toHaveBeenCalledWith(
      expect.objectContaining({ iconColor: LightTheme.text }),
    )
    expect(mockShareButton).toHaveBeenCalledWith(
      expect.objectContaining({ iconColor: LightTheme.text }),
    )

    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
    await render(
      <PlaylistActionsIsland
        isLight={false}
        tracksData={[]}
        playlist={PLAYLIST}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    expect(mockHelpRow).toHaveBeenLastCalledWith({ iconSize: 26, tintColor: DarkTheme.text })
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ iconColor: DarkTheme.text }),
    )
    expect(mockShareButton).toHaveBeenLastCalledWith(
      expect.objectContaining({ iconColor: DarkTheme.text }),
    )
  })
})
