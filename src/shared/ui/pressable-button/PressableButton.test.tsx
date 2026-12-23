import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { impactAsync } from 'expo-haptics'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import * as hapticsModule from '../../lib/haptics'
import { pressGestureGrant, pressGestureTerminate } from '../../lib/testing'
import { PRESS_HAPTIC_CANCEL_DRIFT_PX, PRESS_HAPTIC_DELAY_MS } from '../../lib/usePressHaptic'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from '../focus-ring/FocusRing'
import { DarkTheme, LightTheme } from '../theme/constants'
import { themeModeAtom } from '../theme/model'
import { RADIUSES } from '../theme/themed'
import { PressableButton } from './PressableButton'

jest.mock('react-native/Libraries/Components/Sound/SoundManager', () => ({
  __esModule: true,
  default: { playTouchSound: jest.fn() },
}))

const mockPlayTouchSound = (
  jest.requireMock('react-native/Libraries/Components/Sound/SoundManager') as {
    default: { playTouchSound: jest.Mock }
  }
).default.playTouchSound

const BUTTON_LABEL = 'test-button'
const LINK_LABEL = 'test-link'

// Long enough for RN Pressability to arm and fire its default ~500ms long-press
// timer inside the simulated gesture.
const LONG_PRESS_GESTURE_MS = 520

const mockedImpactAsync = impactAsync as jest.MockedFunction<typeof impactAsync>

// hapticLight merges pulses within a 200ms window and the suite runs faster
// than that — wait it out so each long-press starts from a clean slate.
const waitOutHapticThrottle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 210))

// Unlike TouchableOpacity (which sets minPressDuration to 0), Pressable holds
// onPressOut until Pressability's DEFAULT_MIN_PRESS_DURATION elapses. That
// deferral would land after the early haptic deadline, so the tests move the
// clock past it (without firing timers) before cancelling the press.
const PRESSABILITY_MIN_PRESS_DURATION_MS = 130

// Pressability keeps `onPressOut` pending until the minimum press duration is
// met; jumping the (fake) clock satisfies it without letting the pending haptic
// deadline run.
const terminateAfterMinPressDuration = async (
  button: Parameters<typeof pressGestureTerminate>[0],
): Promise<void> => {
  jest.setSystemTime(Date.now() + PRESSABILITY_MIN_PRESS_DURATION_MS)
  await pressGestureTerminate(button)
}

// Early-haptic tests advance the press delay instead of sleeping it out. The
// clock starts far ahead of wall time (the real-timer tests above leave a recent
// throttle stamp) and steps forward per test, so the module-level 200ms throttle
// never interferes.
const FIRST_FAKE_NOW_MS = 4_000_000_000_000
let fakeNowMs = FIRST_FAKE_NOW_MS

const startFakeHapticsClock = () => {
  jest.useFakeTimers()
  fakeNowMs += 1000
  jest.setSystemTime(fakeNowMs)
}

describe('<PressableButton>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders with button role by default', async () => {
    await render(<PressableButton accessibilityLabel={BUTTON_LABEL} />)

    expect(screen.getByRole('button', { name: BUTTON_LABEL })).toBeTruthy()
  })

  test('explicit accessibilityRole overrides the default', async () => {
    await render(<PressableButton accessibilityRole='link' accessibilityLabel={LINK_LABEL} />)

    expect(screen.getByRole('link', { name: LINK_LABEL })).toBeTruthy()
    expect(screen.queryByRole('button', { name: LINK_LABEL })).toBeNull()
  })

  test('disabled button does not trigger haptics on press', async () => {
    await render(<PressableButton disabled accessibilityLabel={BUTTON_LABEL} />)

    await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'press')

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('disabled button is not focusable', async () => {
    await render(<PressableButton disabled accessibilityLabel={BUTTON_LABEL} />)

    expect(screen.getByRole('button', { name: BUTTON_LABEL })).toHaveProp('focusable', false)
  })

  test('completed press triggers tap haptics', async () => {
    await render(<PressableButton onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)

    await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'press')

    expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
  })

  test('press-in alone does not trigger haptics immediately', async () => {
    await render(<PressableButton accessibilityLabel={BUTTON_LABEL} />)

    await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'pressIn')

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('completed long-press triggers haptics', async () => {
    await render(<PressableButton onLongPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)

    await waitOutHapticThrottle()
    await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'longPress')

    expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
  })

  test('disabled button does not trigger haptics on long-press', async () => {
    await render(<PressableButton disabled accessibilityLabel={BUTTON_LABEL} />)

    await waitOutHapticThrottle()
    await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'longPress')

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('slow press without a long-press action vibrates exactly once', async () => {
    const onPress = jest.fn()
    await waitOutHapticThrottle()
    await render(<PressableButton onPress={onPress} accessibilityLabel={BUTTON_LABEL} />)
    const button = screen.getByRole('button', { name: BUTTON_LABEL })

    // fireEvent('pressIn') calls the prop directly and skips Pressability, while
    // the phantom second vibration comes from Pressability's long-press timer.
    // Entering through the responder path replays the gesture the device runs.
    await pressGestureGrant(button)

    await new Promise(resolve => setTimeout(resolve, LONG_PRESS_GESTURE_MS))

    await fireEvent(button, 'pressOut')
    await fireEvent(button, 'press')

    expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('a press landing before the early deadline still vibrates exactly once', async () => {
    await waitOutHapticThrottle()
    await render(<PressableButton onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)
    const button = screen.getByRole('button', { name: BUTTON_LABEL })
    // Counted at the haptic layer: the 200ms throttle would otherwise mask the
    // second pulse of the race this test reproduces.
    const hapticSpy = jest.spyOn(hapticsModule, 'hapticLight')

    try {
      // Device-proven Android release order: onPress is delivered BEFORE
      // onPressOut, so the early deadline (pressIn+120ms) can land after the
      // press haptic (pressIn+71ms) and pulse a second time 49ms later.
      await fireEvent(button, 'pressIn')
      await new Promise(resolve => setTimeout(resolve, 70))
      await fireEvent(button, 'press')
      await new Promise(resolve => setTimeout(resolve, 150))

      expect(hapticSpy).toHaveBeenCalledTimes(1)
    } finally {
      hapticSpy.mockRestore()
    }
  })

  describe('early press haptic', () => {
    beforeEach(() => {
      startFakeHapticsClock()
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    test('fires once while the finger is still down and not again on release', async () => {
      await render(<PressableButton onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'pressIn')
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)

      await fireEvent(button, 'press')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('a re-granted responder mid-gesture still vibrates only once', async () => {
      const { rerender } = await render(
        <PressableButton key='first' onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />,
      )

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'pressIn')
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'pressOut')
      // The finger stays down a moment longer before the release lands.
      jest.advanceTimersByTime(150)

      // A mid-gesture remount (or a re-granted responder) starts with a clean
      // per-instance dedup flag, so only the vibration-layer window can merge the
      // release pulse into the tap that already pulsed.
      await rerender(
        <PressableButton key='second' onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />,
      )
      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'press')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('fires at release when a fast tap cancels the timer first', async () => {
      await render(<PressableButton onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await pressGestureGrant(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS - 60)
      await terminateAfterMinPressDuration(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()

      await fireEvent(button, 'press')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('stays silent when a scroll claim cancels the press', async () => {
      await render(<PressableButton accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await pressGestureGrant(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS - 60)
      await terminateAfterMinPressDuration(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()
    })

    test('touch drift cancels the early timer and release pulses once', async () => {
      await render(<PressableButton onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'pressIn', { nativeEvent: { pageX: 100, pageY: 100 } })
      await fireEvent(button, 'touchMove', {
        nativeEvent: { pageX: 100 + PRESS_HAPTIC_CANCEL_DRIFT_PX + 4, pageY: 100 },
      })
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()

      await fireEvent(button, 'press')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('small wiggle under the drift threshold keeps the early pulse', async () => {
      await render(<PressableButton accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'pressIn', { nativeEvent: { pageX: 100, pageY: 100 } })
      await fireEvent(button, 'touchMove', {
        nativeEvent: { pageX: 100 + PRESS_HAPTIC_CANCEL_DRIFT_PX - 3, pageY: 100 },
      })
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('movement after the early pulse does not add a second haptic', async () => {
      await render(<PressableButton onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'pressIn', { nativeEvent: { pageX: 100, pageY: 100 } })
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)
      await fireEvent(button, 'touchMove', { nativeEvent: { pageX: 120, pageY: 100 } })
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)
      await fireEvent(button, 'press')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('web-wrapped touch points cancel the early timer too', async () => {
      await render(<PressableButton accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'pressIn', {
        nativeEvent: { touches: [{ pageX: 100, pageY: 100 }] },
      })
      await fireEvent(button, 'touchMove', {
        nativeEvent: { touches: [{ pageX: 120, pageY: 100 }] },
      })
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()
    })

    test('long-press element skips the early timer and vibrates at the menu', async () => {
      await render(
        <PressableButton
          onPress={jest.fn()}
          onLongPress={jest.fn()}
          accessibilityLabel={BUTTON_LABEL}
        />,
      )
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'pressIn')
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS * 2)

      expect(mockedImpactAsync).not.toHaveBeenCalled()

      await fireEvent(button, 'longPress')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('disabled button never starts the timer', async () => {
      await render(<PressableButton disabled accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'pressIn')
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()
    })
  })

  describe('android keyboard focus ring', () => {
    beforeEach(() => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    test('draws no ring while the input modality is disarmed', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      isKeyboardFocusAtom(getSharedTestCtx(), false)
      await renderWithProviders(<PressableButton accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'focus')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('mounts the ring as the last child while focused and drops it on blur', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(<PressableButton accessibilityLabel={BUTTON_LABEL} />)
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()

      await fireEvent(button, 'focus')

      const ring = screen.getByTestId(FOCUS_RING_TEST_ID)
      // Last child + own stacking order: nothing the button renders covers it.
      expect(button.children.at(-1)).toBe(ring)
      expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
        borderWidth: 2,
        bottom: 0,
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
        zIndex: 1,
      })

      await fireEvent(button, 'blur')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('insets the ring horizontally when focusRingHorizontalInset is set', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(
        <PressableButton focusRingHorizontalInset={24} accessibilityLabel={BUTTON_LABEL} />,
      )
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'focus')

      const ring = screen.getByTestId(FOCUS_RING_TEST_ID)
      expect(
        StyleSheet.flatten(
          (ring.parent as { props: { style?: StyleProp<ViewStyle> } }).props.style,
        ),
      ).toMatchObject({ bottom: 0, left: 24, right: 24, top: 0 })
    })

    test('drops the ring of a focused button that turns disabled', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      const { rerender } = await renderWithProviders(
        <PressableButton accessibilityLabel={BUTTON_LABEL} />,
      )
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'focus')
      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()

      // Disabling flips `focusRingEnabled` off; the ring mount is gated by the
      // same flag, so it comes down at once instead of waiting for a blur that a
      // disabled button may never receive (RNTL also refuses to dispatch events
      // to disabled targets, so blur cannot be simulated here).
      await rerender(<PressableButton disabled accessibilityLabel={BUTTON_LABEL} />)

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('uses half the shorter side as the radius of a circular button', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(
        <PressableButton
          accessibilityLabel={BUTTON_LABEL}
          style={{ borderRadius: RADIUSES.round, height: 48, width: 48 }}
        />,
      )

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'focus')

      expect(StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style)).toMatchObject({
        borderRadius: 24,
      })
    })

    test('keeps the accent ring on a regular button', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(<PressableButton accessibilityLabel={BUTTON_LABEL} />)

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'focus')

      expect(
        StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style).borderColor,
      ).toBe(DarkTheme.primary)
    })

    test('draws a white ring on a primary-filled button in the dark theme', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(
        <PressableButton focusRingVariant='contrast' accessibilityLabel={BUTTON_LABEL} />,
      )

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'focus')

      expect(
        StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style).borderColor,
      ).toBe(DarkTheme.text)
    })

    test('draws a black ring on a primary-filled button in the light theme', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      const { ctx } = await renderWithProviders(
        <PressableButton focusRingVariant='contrast' accessibilityLabel={BUTTON_LABEL} />,
      )

      await act(async () => {
        themeModeAtom(ctx, 'light')
      })
      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'focus')

      expect(
        StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style).borderColor,
      ).toBe(LightTheme.text)
    })

    test('follows the border radius declared by a static style', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(
        <PressableButton style={{ borderRadius: 24 }} accessibilityLabel={BUTTON_LABEL} />,
      )

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'focus')

      expect(StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style)).toMatchObject({
        borderRadius: 24,
      })
    })

    test('mounts the same accent ring on web when keyboard modality is armed', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      await renderWithProviders(
        <PressableButton style={{ borderRadius: 24 }} accessibilityLabel={BUTTON_LABEL} />,
      )
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'focus')

      const ringStyle = StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style)
      expect(ringStyle).toMatchObject({
        borderRadius: 24,
        borderWidth: 2,
      })
      expect(ringStyle.borderColor).toBeTruthy()
      expect(StyleSheet.flatten(button.props.style).outlineStyle).toBe('none')
    })

    test('does not mount on iOS', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios')
      await renderWithProviders(<PressableButton accessibilityLabel={BUTTON_LABEL} />)

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'focus')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('skips the ring for controls that draw their own', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(
        <PressableButton focusRingDisabled accessibilityLabel={BUTTON_LABEL} />,
      )

      await fireEvent(screen.getByRole('button', { name: BUTTON_LABEL }), 'focus')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('forwards the caller focus handlers', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      const onFocus = jest.fn()
      const onBlur = jest.fn()
      await renderWithProviders(
        <PressableButton accessibilityLabel={BUTTON_LABEL} {...{ onBlur, onFocus }} />,
      )
      const button = screen.getByRole('button', { name: BUTTON_LABEL })

      await fireEvent(button, 'focus')
      await fireEvent(button, 'blur')

      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
    })
  })

  describe('TV OK gesture', () => {
    let restoreIsTV: ReturnType<typeof jest.spyOn>
    let restorePlatform: ReturnType<typeof jest.replaceProperty>

    beforeEach(() => {
      jest.clearAllMocks()
      restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    })

    afterEach(() => {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    })

    // The device sequence for one OK press: ReactViewGroup dispatches pressIn
    // on the key-down, pressOut on the key-up (Pressability's TV handlers), and
    // the focused view's click listener fires a click (topClick) from
    // View.onKeyUp -> performClick.
    const pressOk = async (button: Parameters<typeof fireEvent>[0]) => {
      await fireEvent(button, 'pressIn', { nativeEvent: {} })
      await fireEvent(button, 'pressOut', { nativeEvent: {} })
      await fireEvent(button, 'click', { nativeEvent: {} })
    }

    test('runs the action once for a full OK key gesture', async () => {
      const onPress = jest.fn()
      await render(<PressableButton onPress={onPress} accessibilityLabel={BUTTON_LABEL} />)

      await pressOk(screen.getByRole('button', { name: BUTTON_LABEL }))

      expect(onPress).toHaveBeenCalledTimes(1)
    })

    test('does not play the Pressability touch sound on TV', async () => {
      await render(<PressableButton onPress={jest.fn()} accessibilityLabel={BUTTON_LABEL} />)

      await pressOk(screen.getByRole('button', { name: BUTTON_LABEL }))

      // The focused native view already plays the system click sound on key-up;
      // a JS touch sound would make every OK press click twice.
      expect(mockPlayTouchSound).not.toHaveBeenCalled()
    })
  })
})
