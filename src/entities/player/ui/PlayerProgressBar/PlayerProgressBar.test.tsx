import { screen } from '@testing-library/react-native'
import { type ColorValue, StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { COLORS, PLAYER_PROGRESS_ALPHA, withAlpha } from 'shared/ui/theme'
import { PlayerProgressBar } from './PlayerProgressBar'

const DURATION = 600_000
const POSITION = 150_000
const THUMB_SIZE = 10
const PLAYED_PERCENT = '25%'

const renderBar = (downloadProgress = 0) =>
  renderWithProviders(
    <PlayerProgressBar
      hideTime
      duration={DURATION}
      position={POSITION}
      downloadProgress={downloadProgress}
    />,
  )

const nodesWithBackground = (color: ColorValue) =>
  screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.backgroundColor === color) ??
  []

const fillStyle = (color: ColorValue) =>
  StyleSheet.flatten(nodesWithBackground(color)[0]?.props.style)

describe('<PlayerProgressBar> fills', () => {
  test('paints the listened progress with the translucent player white', async () => {
    await renderBar()

    expect(nodesWithBackground(withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.played))).toHaveLength(
      1,
    )
  })

  test('keeps the listened fill clearly translucent and the buffered one fainter', () => {
    expect(PLAYER_PROGRESS_ALPHA.played).toBe(0.55)
    expect(PLAYER_PROGRESS_ALPHA.buffered).toBe(0.3)
    expect(PLAYER_PROGRESS_ALPHA.buffered).toBeLessThan(PLAYER_PROGRESS_ALPHA.played)
    expect(PLAYER_PROGRESS_ALPHA.track).toBe(0.2)
  })

  test('starts the buffered segment at the played point instead of under it', async () => {
    await renderBar(0.9)

    const style = fillStyle(withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.buffered))

    expect(style?.left).toBe(PLAYED_PERCENT)
    expect(style?.width).toBe('65%')
  })

  test('clamps the buffered segment when buffering trails playback', async () => {
    await renderBar(0.1)

    const style = fillStyle(withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.buffered))

    expect(style?.left).toBe(PLAYED_PERCENT)
    expect(style?.width).toBe('0%')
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
