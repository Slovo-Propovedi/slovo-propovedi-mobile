import { screen } from '@testing-library/react-native'
import { type ColorValue, StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { COLORS, PLAYER_PROGRESS_ALPHA, withAlpha } from 'shared/ui/theme'
import { PlayerProgressBar } from './PlayerProgressBar'

const DURATION = 600_000
const POSITION = 150_000
const THUMB_SIZE = 10

const renderBar = () =>
  renderWithProviders(<PlayerProgressBar hideTime duration={DURATION} position={POSITION} />)

const nodesWithBackground = (color: ColorValue) =>
  screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.backgroundColor === color) ??
  []

describe('<PlayerProgressBar> fills', () => {
  test('paints the listened progress with the translucent player white', async () => {
    await renderBar()

    expect(nodesWithBackground(withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.played))).toHaveLength(
      1,
    )
  })

  test('keeps the listened fill translucent so it does not read as pure white', async () => {
    expect(PLAYER_PROGRESS_ALPHA.played).toBeLessThanOrEqual(0.7)
  })

  test('paints the buffered layer more transparent than the listened progress', async () => {
    await renderBar()

    expect(
      nodesWithBackground(withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.buffered)),
    ).toHaveLength(1)
  })

  test('paints the unplayed track with the faintest translucent white', async () => {
    await renderBar()

    expect(nodesWithBackground(withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.track))).toHaveLength(
      1,
    )
  })
})

describe('<PlayerProgressBar> thumb', () => {
  test('renders no draggable thumb', async () => {
    await renderBar()

    const thumbSizedNodes =
      screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return (
          style?.position === 'absolute' &&
          style.width === THUMB_SIZE &&
          style.height === THUMB_SIZE
        )
      }) ?? []

    expect(thumbSizedNodes).toHaveLength(0)
  })

  test('keeps the track wired to the pan responder', async () => {
    await renderBar()

    const responderNodes =
      screen.root?.queryAll(node => typeof node.props.onResponderGrant === 'function') ?? []

    expect(responderNodes.length).toBeGreaterThan(0)
  })
})
