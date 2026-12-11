import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { FullscreenControls } from './FullscreenControls'

const BUTTON_SIZE = 24
const PLAY_BUTTON_SIZE = 48
// Wrapper margins around the play button and around prev/next; the pair sum is
// the visual gap (28 + 40 = 68) on both sides, so the trio stays centred.
const PREV_NEXT_MARGIN = 28
const PLAY_MARGIN = 40

const renderControls = () =>
  renderWithProviders(
    <FullscreenControls
      isPlaying={false}
      isBuffering={false}
      togglePlay={jest.fn()}
      toggleTrack={jest.fn()}
      buttonSize={BUTTON_SIZE}
      isTrackButtonDisabled={false}
      playButtonSize={PLAY_BUTTON_SIZE}
    />,
  )

const nodesWithMargin = (margin: number) =>
  screen.root?.queryAll(
    node => StyleSheet.flatten(node.props.style)?.marginHorizontal === margin,
  ) ?? []

describe('<FullscreenControls> transport spacing', () => {
  test('puts prev/next farther from play while keeping symmetric margins', async () => {
    await renderControls()

    expect(nodesWithMargin(PREV_NEXT_MARGIN)).toHaveLength(2)
    expect(nodesWithMargin(PLAY_MARGIN)).toHaveLength(1)
  })
})
