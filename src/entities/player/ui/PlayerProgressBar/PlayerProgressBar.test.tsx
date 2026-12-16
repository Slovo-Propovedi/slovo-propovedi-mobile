import { act, fireEvent, screen } from '@testing-library/react-native'
import { type ColorValue, Platform, StyleSheet } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { SLIDER_FOCUS_RING_TEST_ID } from 'shared/ui'
import { COLORS, PLAYER_PROGRESS_ALPHA, withAlpha } from 'shared/ui/theme'
import { PlayerProgressBar } from './PlayerProgressBar'

const DURATION = 600_000
const POSITION = 150_000
const THUMB_SIZE = 10
const PLAYED_PERCENT = '25%'
const ORIGINAL_PLATFORM = Platform.OS
const SEEK_SLIDER_LABEL = 'Перетащить полосу'
const FOCUS_RING_ID = SLIDER_FOCUS_RING_TEST_ID
const DURATION_SECONDS = DURATION / 1000
const POSITION_SECONDS = POSITION / 1000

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

const renderFocusableBar = (onFocusChange = jest.fn()) =>
  renderWithProviders(
    <PlayerProgressBar
      hideTime
      duration={DURATION}
      position={POSITION}
      onFocusChange={onFocusChange}
    />,
  )

const focusBar = async (element: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    fireEvent(element, 'focus')
  })
}

const blurBar = async (element: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    fireEvent(element, 'blur')
  })
}

describe('<PlayerProgressBar> focus', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
  })

  afterEach(() => {
    Platform.OS = ORIGINAL_PLATFORM
  })

  test('android touch: draws no ring while the input modality is disarmed', async () => {
    Platform.OS = 'android'
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    await renderFocusableBar()

    const slider = screen.getByRole('slider', { name: SEEK_SLIDER_LABEL })

    await focusBar(slider)

    expect(screen.queryByTestId(FOCUS_RING_ID)).toBeNull()
  })

  test('android: forwards the strict chain focus links to the slider host', async () => {
    Platform.OS = 'android'
    const ref = jest.fn()
    await renderWithProviders(
      <PlayerProgressBar
        hideTime
        duration={DURATION}
        position={POSITION}
        onFocusChange={jest.fn()}
        dpadFocus={{ nextFocusDown: 7, nextFocusUp: 3, ref }}
      />,
    )
    const slider = screen.getByRole('slider', { name: SEEK_SLIDER_LABEL })

    expect(slider.props.nextFocusDown).toBe(7)
    expect(slider.props.nextFocusUp).toBe(3)
    expect(ref).toHaveBeenCalled()
  })

  test('stays a plain surface when no focus consumer is wired', async () => {
    Platform.OS = 'web'
    await renderBar()

    expect(screen.queryByRole('slider')).toBeNull()
  })

  test('web: exposes itself as a focusable slider with the playback value', async () => {
    Platform.OS = 'web'
    await renderFocusableBar()

    const slider = screen.getByRole('slider', { name: SEEK_SLIDER_LABEL })

    expect(slider.props.tabIndex).toBe(0)
    expect(slider).toHaveAccessibilityValue({
      max: DURATION_SECONDS,
      min: 0,
      now: POSITION_SECONDS,
    })
  })

  test('ios: stays a plain surface even when a focus consumer is wired', async () => {
    Platform.OS = 'ios'
    await renderFocusableBar()

    expect(screen.queryByRole('slider')).toBeNull()
  })

  test('web: reports focus and paints the ring until blur', async () => {
    Platform.OS = 'web'
    const onFocusChange = jest.fn()
    await renderFocusableBar(onFocusChange)

    const slider = screen.getByRole('slider', { name: SEEK_SLIDER_LABEL })

    expect(screen.queryByTestId(FOCUS_RING_ID)).toBeNull()

    await focusBar(slider)

    expect(onFocusChange).toHaveBeenLastCalledWith(true)
    expect(screen.getByTestId(FOCUS_RING_ID)).toBeTruthy()

    await blurBar(slider)

    expect(onFocusChange).toHaveBeenLastCalledWith(false)
    expect(screen.queryByTestId(FOCUS_RING_ID)).toBeNull()
  })

  test('android: is focusable, ringed on focus, and traps the horizontal D-pad', async () => {
    Platform.OS = 'android'
    await renderFocusableBar()

    const slider = screen.getByRole('slider', { name: SEEK_SLIDER_LABEL })

    expect(slider.props.focusable).toBe(true)

    const focusGuides =
      screen.root?.queryAll(
        node => node.props.trapFocusLeft === true && node.props.trapFocusRight === true,
      ) ?? []

    expect(focusGuides).toHaveLength(1)

    await focusBar(slider)

    expect(screen.getByTestId(FOCUS_RING_ID)).toBeTruthy()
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
