import { render } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { SLIDER_REST_INSET } from 'shared/ui'
import { DarkTheme, LightTheme, PLAYER_SIZES } from 'shared/ui/theme'
import { PlaylistActionsIsland } from './PlaylistActionsIsland'

const LISTEN_PLAYLIST_PATH = '/listen/playlist'
const SEARCH_PLAYLIST_PATH = '/search/playlist'

const mockUseTheme = jest.fn()
const mockHelpRow = jest.fn()
const mockHeaderMenu = jest.fn()
const mockShareButton = jest.fn()
let mockPathname = LISTEN_PLAYLIST_PATH
let mockIsFocused = true

jest.mock('expo-router', () => ({
  useIsFocused: () => mockIsFocused,
  usePathname: () => mockPathname,
}))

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
    PlaylistHeaderMenu: (props: {
      beforeMenu?: ReactNode
      iconColor?: string
      menuKeyFallback?: boolean
    }) => {
      mockHeaderMenu({ iconColor: props.iconColor, menuKeyFallback: props.menuKeyFallback })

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

const CACHE_STATUS = { allCached: false, cachedCount: 0, totalCount: 0 }

describe('<PlaylistActionsIsland>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname = LISTEN_PLAYLIST_PATH
    mockIsFocused = true
    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('marks the actions island as the page header block for the sticky chip clamp', async () => {
    await render(
      <PlaylistActionsIsland
        isLight
        tracksData={[]}
        playlist={PLAYLIST}
        cacheStatus={CACHE_STATUS}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    const props = mockGlassPill.mock.calls.at(-1)?.[0] as
      { ref?: (node: unknown) => void } | undefined
    const attributes: Record<string, string> = {}
    props?.ref?.({
      setAttribute: (name: string, value: string) => {
        attributes[name] = value
      },
    })

    expect(attributes['data-page-header']).toBe('true')
  })

  test('keeps the capsule shape at the collapsed pill height and the static gutter', async () => {
    const { getByTestId } = await render(
      <PlaylistActionsIsland
        isLight
        tracksData={[]}
        playlist={PLAYLIST}
        cacheStatus={CACHE_STATUS}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    const host = getByTestId('playlist-actions-island')

    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      flexDirection: 'row',
      height: PLAYER_SIZES.miniPlayerHeight,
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
        cacheStatus={CACHE_STATUS}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    expect(mockHelpRow).toHaveBeenCalledWith({ iconSize: 34, tintColor: LightTheme.text })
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
        cacheStatus={CACHE_STATUS}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    expect(mockHelpRow).toHaveBeenLastCalledWith({ iconSize: 34, tintColor: DarkTheme.text })
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ iconColor: DarkTheme.text }),
    )
    expect(mockShareButton).toHaveBeenLastCalledWith(
      expect.objectContaining({ iconColor: DarkTheme.text }),
    )
  })

  test('arms the MENU-key fallback only on the playlist routes', async () => {
    const renderIsland = () =>
      render(
        <PlaylistActionsIsland
          isLight
          tracksData={[]}
          playlist={PLAYLIST}
          cacheStatus={CACHE_STATUS}
          onAddAllToPlaylist={jest.fn()}
          playlistTitle={PLAYLIST.title}
        />,
      )

    mockPathname = LISTEN_PLAYLIST_PATH
    await renderIsland()
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ menuKeyFallback: true }),
    )

    mockPathname = SEARCH_PLAYLIST_PATH
    await renderIsland()
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ menuKeyFallback: true }),
    )

    mockPathname = '/listen'
    await renderIsland()
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ menuKeyFallback: false }),
    )

    // A hidden screen from the other stack still sees a playlist pathname;
    // only the focused screen may arm the fallback.
    mockPathname = LISTEN_PLAYLIST_PATH
    mockIsFocused = false
    await renderIsland()
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ menuKeyFallback: false }),
    )
  })

  test('threads the page share builder to the share button', async () => {
    const buildShareUrl = () => 'https://example.test/share'

    await render(
      <PlaylistActionsIsland
        isLight
        tracksData={[]}
        playlist={PLAYLIST}
        cacheStatus={CACHE_STATUS}
        buildShareUrl={buildShareUrl}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    expect(mockShareButton).toHaveBeenLastCalledWith(expect.objectContaining({ buildShareUrl }))
  })

  test('arms the MENU-key fallback on the preacher playlist routes', async () => {
    const renderIsland = () =>
      render(
        <PlaylistActionsIsland
          isLight
          tracksData={[]}
          playlist={PLAYLIST}
          cacheStatus={CACHE_STATUS}
          onAddAllToPlaylist={jest.fn()}
          playlistTitle={PLAYLIST.title}
        />,
      )

    mockPathname = '/listen/preacher-playlist'
    await renderIsland()
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ menuKeyFallback: true }),
    )

    mockPathname = '/search/preacher-playlist'
    await renderIsland()
    expect(mockHeaderMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ menuKeyFallback: true }),
    )
  })
})
