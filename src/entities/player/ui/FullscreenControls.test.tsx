import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { PLAYER_TRANSPORT_SLOTS } from 'shared/ui/layout'
import { PLAYER_SIZES } from 'shared/ui/theme'
import { FullscreenControls } from './FullscreenControls'

const BUTTON_SIZE = PLAYER_SIZES.fullscreenControlSize
const PLAY_BUTTON_SIZE = PLAYER_SIZES.fullscreenPlaySize
// The trio must occupy the shared transport slots: the same margins and fixed
// widths the actions row mirrors, so the two rows share their column centres.
const PREV_NEXT_MARGIN = PLAYER_TRANSPORT_SLOTS.side.margin
const PLAY_MARGIN = PLAYER_TRANSPORT_SLOTS.center.margin
const SIDE_SLOT_WIDTH = PLAYER_TRANSPORT_SLOTS.side.size
const PLAY_SLOT_WIDTH = PLAYER_TRANSPORT_SLOTS.center.size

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

const nodesWithWidth = (width: number) =>
  screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.width === width) ?? []

describe('<FullscreenControls> transport spacing', () => {
  test('puts prev/next farther from play while keeping symmetric margins', async () => {
    await renderControls()

    expect(nodesWithMargin(PREV_NEXT_MARGIN)).toHaveLength(2)
    expect(nodesWithMargin(PLAY_MARGIN)).toHaveLength(1)
  })

  test('slots the trio at fixed transport widths so the actions row can mirror them', async () => {
    await renderControls()

    expect(nodesWithWidth(SIDE_SLOT_WIDTH)).toHaveLength(2)
    expect(nodesWithWidth(PLAY_SLOT_WIDTH)).toHaveLength(1)
  })
})
