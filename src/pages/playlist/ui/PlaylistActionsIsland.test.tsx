import { render } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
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

// The native header already pads its subviews by ~16dp on both platforms; the
// island only adds the difference to the content gutter, statically.
const HEADER_NATIVE_INSET = 16
const EXPECTED_MARGIN = SLIDER_REST_INSET - HEADER_NATIVE_INSET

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

  test('keeps the capsule shape, the expanded height and the static gutter', async () => {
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
      marginRight: EXPECTED_MARGIN,
    })
    expect(mockGlassPill).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, shape: 'capsule' }),
    )
    expect(mockGlassPill.mock.calls[0][0]).not.toHaveProperty('blurTarget')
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
