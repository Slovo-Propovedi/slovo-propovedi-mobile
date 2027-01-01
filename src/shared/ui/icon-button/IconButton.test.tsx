import { fireEvent, render, screen, userEvent } from '@testing-library/react-native'
import { Platform, Text } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from '../focus-ring/FocusRing'
import { DarkTheme } from '../theme/constants'
import { IconButton } from './IconButton'

const LABEL = 'Test button'

// children and testID are rejected at the type level (IconButtonProps bans
// them), so there is no runtime behaviour to assert for those props.
const renderIconButton = (props = {}) =>
  render(<IconButton Icon={<Text>icon</Text>} accessibilityLabel={LABEL} {...props} />)

describe('<IconButton>', () => {
  test('renders the Icon node', async () => {
    await renderIconButton()

    expect(screen.getByText('icon')).toBeTruthy()
  })

  test('propagates accessibilityLabel to the button role', async () => {
    await renderIconButton()

    expect(screen.getByRole('button', { name: LABEL })).toBeTruthy()
  })

  test('style function receives the pressed state', async () => {
    const styleFn = jest.fn(() => ({ backgroundColor: 'red' }))
    await renderIconButton({ style: styleFn })

    const user = userEvent.setup()
    await user.press(screen.getByRole('button', { name: LABEL }))

    // react-native-tvos fork: Pressable state carries `focused` alongside `pressed`.
    expect(styleFn).toHaveBeenCalledWith({ focused: false, pressed: true })
  })

  test('applies the pressed opacity on top of a static style', async () => {
    // testOnly_pressed forces the pressed state: react-native-tvos exposes
    // onPressIn/onPressOut directly on the host view, so userEvent.press no
    // longer holds a pressed frame long enough to observe between presses.
    // eslint-disable-next-line camelcase -- React Native's public Pressable prop is snake_case
    await renderIconButton({ style: { backgroundColor: 'red' }, testOnly_pressed: true })

    expect(screen.getByRole('button', { name: LABEL })).toHaveStyle({
      backgroundColor: 'red',
      opacity: 0.6,
    })
  })

  test('disablePressVisual drops the pressed opacity', async () => {
    // testOnly_pressed forces the pressed state (see the opacity test above).
    await renderIconButton({
      disablePressVisual: true,
      style: { backgroundColor: 'red' },
      // eslint-disable-next-line camelcase -- React Native's public Pressable prop is snake_case
      testOnly_pressed: true,
    })

    expect(screen.getByRole('button', { name: LABEL })).not.toHaveStyle({ opacity: 0.6 })
  })

  test('calls onPress when pressed', async () => {
    const onPressMock = jest.fn()
    await renderIconButton({ onPress: onPressMock })

    const user = userEvent.setup()
    await user.press(screen.getByRole('button', { name: LABEL }))

    expect(onPressMock).toHaveBeenCalledTimes(1)
  })

  test('passes the contrast ring variant through to the focus ring', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      await renderWithProviders(
        <IconButton
          Icon={<Text>icon</Text>}
          accessibilityLabel={LABEL}
          focusRingVariant='contrast'
        />,
      )
      const button = screen.getByRole('button', { name: LABEL })

      await fireEvent(button, 'focus')

      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toHaveStyle({
        borderColor: DarkTheme.text,
      })
    } finally {
      jest.restoreAllMocks()
    }
  })

  test('draws the android keyboard focus ring while the button is focused', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      await renderWithProviders(<IconButton Icon={<Text>icon</Text>} accessibilityLabel={LABEL} />)
      const button = screen.getByRole('button', { name: LABEL })

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()

      await fireEvent(button, 'focus')
      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()

      await fireEvent(button, 'blur')
      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      jest.restoreAllMocks()
    }
  })
})
