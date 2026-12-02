import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { SLIDER_REST_INSET } from 'shared/ui'
import { RADIUSES } from 'shared/ui/theme'
import { PlaylistActionsIsland } from './PlaylistActionsIsland'

const HEADER_NATIVE_INSET = 16
const EXPECTED_MARGIN = SLIDER_REST_INSET - HEADER_NATIVE_INSET
const ISLAND_WIDTH = 100
const mockWindowWidth = 390
const MEASURED_X = mockWindowWidth - HEADER_NATIVE_INSET - ISLAND_WIDTH

const mockGlassSurface = jest.fn()

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: 844, width: mockWindowWidth }),
}))

jest.mock('shared/ui', () => ({
  GlassSurface: (props: unknown) => {
    const { View: MockView } = jest.requireActual('react-native')
    mockGlassSurface(props)

    return <MockView testID='glass-surface' />
  },
}))

jest.mock('features/onboarding', () => ({
  OnboardingHelpRow: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

jest.mock('./PlaylistHeaderMenu', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { PlaylistHeaderMenu: () => <MockText>menu</MockText> }
})

jest.mock('./PlaylistShareButton', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { PlaylistShareButton: () => <MockText>share</MockText> }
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
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps the capsule shape and derives its right gutter from the header inset', async () => {
    mockMeasureInWindow({ height: 52, width: ISLAND_WIDTH, x: MEASURED_X, y: 0 })

    const { getByTestId } = await render(
      <PlaylistActionsIsland
        isLight
        tracksData={[]}
        iconColor='#ffffff'
        playlist={PLAYLIST}
        onAddAllToPlaylist={jest.fn()}
        playlistTitle={PLAYLIST.title}
      />,
    )

    const host = getByTestId('playlist-actions-island')

    expect(StyleSheet.flatten(host.props.style)).toMatchObject({ borderRadius: RADIUSES.round })
    expect(mockGlassSurface).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, radius: RADIUSES.round }),
    )
    expect(mockGlassSurface.mock.calls[0][0]).not.toHaveProperty('blurTarget')

    await fireEvent(host, 'layout', {
      nativeEvent: { layout: { height: 52, width: ISLAND_WIDTH, x: 0, y: 0 } },
    })

    await waitFor(() => {
      expect(StyleSheet.flatten(getByTestId('playlist-actions-island').props.style)).toMatchObject({
        marginRight: EXPECTED_MARGIN,
      })
    })
  })
})
