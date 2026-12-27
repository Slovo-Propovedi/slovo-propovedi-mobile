import { fireEvent, render, screen } from '@testing-library/react-native'
import { impactAsync } from 'expo-haptics'
import { Platform, StyleSheet, Text } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import * as hapticsModule from '../../lib/haptics'
import { pressGestureGrant, pressGestureRelease, pressGestureTerminate } from '../../lib/testing'
import { PRESS_HAPTIC_DELAY_MS } from '../../lib/usePressHaptic'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from '../focus-ring/FocusRing'
import { TouchableButton } from './TouchableButton'

jest.mock('react-native/Libraries/Components/Sound/SoundManager', () => ({
  __esModule: true,
  default: { playTouchSound: jest.fn() },
}))

const mockPlayTouchSound = (
  jest.requireMock('react-native/Libraries/Components/Sound/SoundManager') as {
    default: { playTouchSound: jest.Mock }
  }
).default.playTouchSound

const mockedImpactAsync = impactAsync as jest.MockedFunction<typeof impactAsync>

// Long enough for RN Pressability to arm and fire its default ~500ms long-press
// timer inside the simulated gesture.
const LONG_PRESS_GESTURE_MS = 520

// hapticLight merges pulses within a 200ms window and the suite runs faster
// than that — wait it out so each long-press starts from a clean slate.
const waitOutHapticThrottle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 210))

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

describe('<TouchableButton>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('defaults to the button role', async () => {
    await render(
      <TouchableButton onPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    expect(screen.getByRole('button', { name: 'tap' })).toBeTruthy()
  })

  test('accepts an explicit role override', async () => {
    await render(
      <TouchableButton onPress={jest.fn()} accessibilityRole='link'>
        <Text>tap</Text>
      </TouchableButton>,
    )

    expect(screen.getByRole('link', { name: 'tap' })).toBeTruthy()
  })

  test('disabled button does not trigger haptics on press', async () => {
    await render(
      <TouchableButton disabled onPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await fireEvent(screen.getByRole('button', { name: 'tap' }), 'press')

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('hapticDisabled button does not trigger haptics on press', async () => {
    await render(
      <TouchableButton hapticDisabled onPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await fireEvent(screen.getByRole('button', { name: 'tap' }), 'press')

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('completed press triggers tap haptics', async () => {
    await render(
      <TouchableButton onPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await fireEvent(screen.getByRole('button', { name: 'tap' }), 'press')

    expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
  })

  test('press-in alone does not trigger haptics immediately', async () => {
    await render(
      <TouchableButton onPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await pressGestureGrant(screen.getByRole('button', { name: 'tap' }))

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('hapticDisabled button still fires onPressIn', async () => {
    const onPressIn = jest.fn()
    await render(
      <TouchableButton hapticDisabled onPress={jest.fn()} onPressIn={onPressIn}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await pressGestureGrant(screen.getByRole('button', { name: 'tap' }))

    expect(onPressIn).toHaveBeenCalledTimes(1)
  })

  test('completed long-press triggers haptics', async () => {
    await render(
      <TouchableButton onLongPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await waitOutHapticThrottle()
    await fireEvent(screen.getByRole('button', { name: 'tap' }), 'longPress')

    expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
  })

  test('disabled button does not trigger haptics on long-press', async () => {
    await render(
      <TouchableButton disabled onLongPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await waitOutHapticThrottle()
    await fireEvent(screen.getByRole('button', { name: 'tap' }), 'longPress')

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('hapticDisabled button does not trigger haptics on long-press', async () => {
    await render(
      <TouchableButton hapticDisabled onLongPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )

    await waitOutHapticThrottle()
    await fireEvent(screen.getByRole('button', { name: 'tap' }), 'longPress')

    expect(mockedImpactAsync).not.toHaveBeenCalled()
  })

  test('slow press without a long-press action vibrates exactly once', async () => {
    const onPress = jest.fn()
    await waitOutHapticThrottle()
    await render(
      <TouchableButton onPress={onPress}>
        <Text>tap</Text>
      </TouchableButton>,
    )
    const button = screen.getByRole('button', { name: 'tap' })

    // fireEvent('pressIn') calls the prop directly and skips Pressability, while
    // the phantom second vibration comes from Pressability's long-press timer.
    // Entering through the responder path replays the gesture the device runs.
    await pressGestureGrant(button)

    await new Promise(resolve => setTimeout(resolve, LONG_PRESS_GESTURE_MS))

    await pressGestureRelease(button)

    expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('a press landing before the early deadline still vibrates exactly once', async () => {
    await waitOutHapticThrottle()
    await render(
      <TouchableButton onPress={jest.fn()}>
        <Text>tap</Text>
      </TouchableButton>,
    )
    const button = screen.getByRole('button', { name: 'tap' })
    // Counted at the haptic layer: the 200ms throttle would otherwise mask the
    // second pulse of the race this test reproduces.
    const hapticSpy = jest.spyOn(hapticsModule, 'hapticLight')

    try {
      // Device-proven Android release order: onPress is delivered BEFORE
      // onPressOut, so the early deadline (pressIn+120ms) can land after the
      // press haptic (pressIn+71ms) and pulse a second time 49ms later.
      await pressGestureGrant(button)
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
      await render(
        <TouchableButton onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await pressGestureGrant(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)

      await fireEvent(button, 'press')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('fires at release when a fast tap cancels the timer first', async () => {
      await render(
        <TouchableButton onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await pressGestureGrant(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS - 60)
      await pressGestureTerminate(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()

      await fireEvent(button, 'press')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('stays silent when a scroll claim cancels the press', async () => {
      await render(
        <TouchableButton>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await pressGestureGrant(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS - 60)
      await pressGestureTerminate(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()
    })

    test('long-press element skips the early timer and vibrates at the menu', async () => {
      await render(
        <TouchableButton onPress={jest.fn()} onLongPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await pressGestureGrant(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS * 2)

      expect(mockedImpactAsync).not.toHaveBeenCalled()

      await fireEvent(button, 'longPress')

      expect(mockedImpactAsync).toHaveBeenCalledTimes(1)
    })

    test('hapticDisabled button never starts the timer', async () => {
      await render(
        <TouchableButton hapticDisabled onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await pressGestureGrant(button)
      jest.advanceTimersByTime(PRESS_HAPTIC_DELAY_MS)

      expect(mockedImpactAsync).not.toHaveBeenCalled()
    })

    test('disabled button never starts the timer', async () => {
      await render(
        <TouchableButton disabled onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await pressGestureGrant(button)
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
      await renderWithProviders(
        <TouchableButton onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await fireEvent(button, 'focus')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('mounts the ring as the last child while focused and drops it on blur', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(
        <TouchableButton onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()

      await fireEvent(button, 'focus')

      const ring = screen.getByTestId(FOCUS_RING_TEST_ID)
      expect(button.children.at(-1)).toBe(ring)
      expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
        borderWidth: 2,
        position: 'absolute',
        zIndex: 1,
      })

      await fireEvent(button, 'blur')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('drops the ring of a focused button that turns disabled', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      const { rerender } = await renderWithProviders(
        <TouchableButton onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await fireEvent(button, 'focus')
      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()

      // Disabling flips `focusRingEnabled` off; the ring mount is gated by the
      // same flag, so it comes down at once instead of waiting for a blur that a
      // disabled button may never receive (RNTL also refuses to dispatch events
      // to disabled targets, so blur cannot be simulated here).
      await rerender(
        <TouchableButton disabled onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('mounts the same accent ring on web when keyboard modality is armed', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      await renderWithProviders(
        <TouchableButton onPress={jest.fn()} style={{ borderRadius: 12 }}>
          <Text>tap</Text>
        </TouchableButton>,
      )
      const button = screen.getByRole('button', { name: 'tap' })

      await fireEvent(button, 'focus')

      expect(StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style)).toMatchObject({
        borderRadius: 12,
        borderWidth: 2,
      })
      expect(StyleSheet.flatten(button.props.style).outlineStyle).toBe('none')
    })

    test('does not mount on iOS', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios')
      await renderWithProviders(
        <TouchableButton onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )

      await fireEvent(screen.getByRole('button', { name: 'tap' }), 'focus')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })

    test('skips the ring for controls that draw their own', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderWithProviders(
        <TouchableButton focusRingDisabled onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )

      await fireEvent(screen.getByRole('button', { name: 'tap' }), 'focus')

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    })
  })

  describe('nextFocus routes', () => {
    const focusRoutes = {
      nextFocusDown: 12,
      nextFocusLeft: 13,
      nextFocusRight: 14,
      nextFocusUp: 11,
    }

    let restorePlatform: ReturnType<typeof jest.replaceProperty>
    let restoreIsTV: ReturnType<typeof jest.spyOn>

    beforeEach(() => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
      restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    })

    afterEach(() => {
      restorePlatform.restore()
      restoreIsTV.mockRestore()
    })

    const expectRoutesOnHost = async (isTV: boolean) => {
      restoreIsTV.mockReturnValue(isTV)
      await render(
        <TouchableButton onPress={jest.fn()} {...focusRoutes}>
          <Text>tap</Text>
        </TouchableButton>,
      )

      const button = screen.getByRole('button', { name: 'tap' })
      expect(button.props.nextFocusUp).toBe(focusRoutes.nextFocusUp)
      expect(button.props.nextFocusDown).toBe(focusRoutes.nextFocusDown)
      expect(button.props.nextFocusLeft).toBe(focusRoutes.nextFocusLeft)
      expect(button.props.nextFocusRight).toBe(focusRoutes.nextFocusRight)
    }

    test('keeps numeric D-pad routes on Android phones', async () => {
      await expectRoutesOnHost(false)
    })

    test('keeps numeric D-pad routes on Android TV', async () => {
      await expectRoutesOnHost(true)
    })

    test('keeps numeric D-pad routes on web', async () => {
      restorePlatform.restore()
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      await expectRoutesOnHost(false)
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
      await render(
        <TouchableButton onPress={onPress}>
          <Text>tap</Text>
        </TouchableButton>,
      )

      await pressOk(screen.getByRole('button', { name: 'tap' }))

      expect(onPress).toHaveBeenCalledTimes(1)
    })

    test('does not play the Pressability touch sound on TV', async () => {
      await render(
        <TouchableButton onPress={jest.fn()}>
          <Text>tap</Text>
        </TouchableButton>,
      )

      await pressOk(screen.getByRole('button', { name: 'tap' }))

      // The focused native view already plays the system click sound on key-up;
      // a JS touch sound would make every OK press click twice.
      expect(mockPlayTouchSound).not.toHaveBeenCalled()
    })
  })
})
