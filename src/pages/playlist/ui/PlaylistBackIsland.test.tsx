import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { SLIDER_REST_INSET } from 'shared/ui'
import { BAR_CIRCLE_SIZE } from 'shared/ui/layout'
import { RADIUSES } from 'shared/ui/theme'
import { PlaylistBackIsland } from './PlaylistBackIsland'

// Native header subviews start with the toolbar's / navigation bar's own ~16dp
// inset; the island only adds the difference to the content gutter.
const HEADER_NATIVE_INSET = 16
const EXPECTED_MARGIN = SLIDER_REST_INSET - HEADER_NATIVE_INSET

const mockGlassSurface = jest.fn()

jest.mock('shared/ui', () => ({
  GlassSurface: (props: unknown) => {
    const { View: MockView } = jest.requireActual('react-native')
    mockGlassSurface(props)

    return <MockView testID='glass-surface' />
  },
}))

jest.mock('expo-router', () => ({
  usePathname: () => '/listen',
}))

jest.mock('widgets/sub-screen-header-back', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { HeaderBackButton: () => <MockText testID='back-chevron'>back</MockText> }
})

describe('<PlaylistBackIsland>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('is a strict circle that derives its gutter from the native header inset', async () => {
    mockMeasureInWindow({
      height: BAR_CIRCLE_SIZE,
      width: BAR_CIRCLE_SIZE,
      x: HEADER_NATIVE_INSET,
      y: 0,
    })

    const { getByTestId } = await render(<PlaylistBackIsland isLight iconColor='#ffffff' />)

    const host = getByTestId('playlist-back-island')

    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      borderRadius: RADIUSES.round,
      height: BAR_CIRCLE_SIZE,
      width: BAR_CIRCLE_SIZE,
    })
    expect(mockGlassSurface).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, radius: RADIUSES.round }),
    )
    // `undefined` inherits the provider target exactly like the tab bar; the
    // island lives outside the page's BlurTargetView, so it must not opt out.
    expect(mockGlassSurface.mock.calls[0][0]).not.toHaveProperty('blurTarget')

    await fireEvent(host, 'layout', {
      nativeEvent: { layout: { height: BAR_CIRCLE_SIZE, width: BAR_CIRCLE_SIZE, x: 0, y: 0 } },
    })

    await waitFor(() => {
      expect(StyleSheet.flatten(getByTestId('playlist-back-island').props.style)).toMatchObject({
        marginLeft: EXPECTED_MARGIN,
      })
    })
    expect(getByTestId('back-chevron')).toHaveTextContent('back')
  })
})
