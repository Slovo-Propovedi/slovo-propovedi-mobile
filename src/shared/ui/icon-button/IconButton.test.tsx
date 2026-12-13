import { render, screen, userEvent } from '@testing-library/react-native'
import { Platform, StyleSheet, Text } from 'react-native'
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

  test('calls onPress when pressed', async () => {
    const onPressMock = jest.fn()
    await renderIconButton({ onPress: onPressMock })

    const user = userEvent.setup()
    await user.press(screen.getByRole('button', { name: LABEL }))

    expect(onPressMock).toHaveBeenCalledTimes(1)
  })

  describe('web focus outline', () => {
    afterEach(() => {
      jest.restoreAllMocks()
    })

    test('suppresses the browser focus outline on web', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      await renderIconButton()

      const buttonStyle = StyleSheet.flatten(
        screen.getByRole('button', { name: LABEL }).props.style,
      )

      expect(buttonStyle).toMatchObject({ outlineStyle: 'none' })
    })

    test('leaves the native host style without an outline override', async () => {
      await renderIconButton()

      const buttonStyle = StyleSheet.flatten(
        screen.getByRole('button', { name: LABEL }).props.style,
      )

      expect(buttonStyle?.outlineStyle).toBeUndefined()
    })
  })
})
