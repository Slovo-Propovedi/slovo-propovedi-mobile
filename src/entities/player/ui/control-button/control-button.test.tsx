import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { pressGestureGrant, pressGestureTerminate } from 'shared/lib/testing'
import { PlayerControlButton } from './control-button'
import { PlayerControlButtonType } from './control-button.types'

const mockEntypoSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const Actual = jest.requireActual('@expo/vector-icons')
  return {
    ...Actual,
    Entypo: (props: Record<string, unknown>) => {
      mockEntypoSpy(props)
      return <Actual.Entypo {...props} />
    },
  }
})

const renderButton = (props = {}) =>
  render(<PlayerControlButton type={PlayerControlButtonType.Play} {...props} />)

const getLastIconProps = async (props = {}) => {
  mockEntypoSpy.mockClear()
  await renderButton(props)
  return mockEntypoSpy.mock.calls[0][0]
}

describe('<PlayerControlButton>', () => {
  beforeEach(() => {
    mockEntypoSpy.mockClear()
  })

  test('renders a button', async () => {
    await renderButton()

    const button = screen.getByRole('button')

    expect(button).toBeTruthy()
  })

  test('calls onPress when pressed', async () => {
    const onPressMock = jest.fn()

    await renderButton({ onPress: onPressMock })

    await fireEvent.press(screen.getByRole('button'))

    expect(onPressMock).toHaveBeenCalledTimes(1)
  })

  test('calls onPressOut when pressed out', async () => {
    const onPressOutMock = jest.fn()

    await renderButton({ onPressOut: onPressOutMock })

    const button = screen.getByRole('button')
    await pressGestureGrant(button)
    await pressGestureTerminate(button)

    // Pressable holds onPressOut until Pressability's minimum press duration
    // elapses, so the forwarded callback arrives asynchronously.
    await waitFor(() => expect(onPressOutMock).toHaveBeenCalledTimes(1))
  })

  test('calls onLongPress on long press', async () => {
    const onLongPressMock = jest.fn()

    await renderButton({ onLongPress: onLongPressMock })

    await fireEvent(screen.getByRole('button'), 'longPress')

    expect(onLongPressMock).toHaveBeenCalledTimes(1)
  })

  test('is disabled when isDisabled is true', async () => {
    await renderButton({ isDisabled: true })

    const button = screen.getByRole('button')

    expect(button).toBeDisabled()
  })

  test('does not call onPress when disabled', async () => {
    const onPressMock = jest.fn()

    await renderButton({ isDisabled: true, onPress: onPressMock })

    await fireEvent.press(screen.getByRole('button'))

    expect(onPressMock).not.toHaveBeenCalled()
  })

  test('renders correct icon name for type=Next', async () => {
    const iconProps = await getLastIconProps({ type: PlayerControlButtonType.Next })

    expect(iconProps.name).toBe('controller-fast-forward')
  })

  test('renders correct icon name for type=Pause', async () => {
    const iconProps = await getLastIconProps({ type: PlayerControlButtonType.Pause })

    expect(iconProps.name).toBe('controller-paus')
  })

  test('renders correct icon name for type=Play', async () => {
    const iconProps = await getLastIconProps({ type: PlayerControlButtonType.Play })

    expect(iconProps.name).toBe('controller-play')
  })

  test('renders correct icon name for type=Prev', async () => {
    const iconProps = await getLastIconProps({ type: PlayerControlButtonType.Prev })

    expect(iconProps.name).toBe('controller-fast-backward')
  })

  test('forwards the native D-pad focus target to its button', async () => {
    const onFocus = jest.fn()
    await renderButton({
      dpadFocus: { focusable: false, nextFocusRight: 12, onFocus },
    })

    const button = screen.getByRole('button')

    expect(button.props.focusable).toBe(false)
    expect(button.props.nextFocusRight).toBe(12)

    fireEvent(button, 'focus')

    expect(onFocus).toHaveBeenCalledTimes(1)
  })

  test('applies custom color to icon when color prop is provided', async () => {
    const iconProps = await getLastIconProps({ color: 'red' })

    const hasColorStyle = iconProps.style?.some?.(
      (s: Record<string, unknown>) => s?.color === 'red',
    )
    expect(hasColorStyle).toBe(true)
  })

  test('applies disabled icon style when isDisabled is true', async () => {
    const iconProps = await getLastIconProps({ isDisabled: true })

    const hasDisabledStyle = iconProps.style?.some?.(
      (s: Record<string, unknown>) => s?.color === '#d3d3d3',
    )
    expect(hasDisabledStyle).toBe(true)
  })

  test('passes custom size to Entypo', async () => {
    const iconProps = await getLastIconProps({ size: 32 })

    expect(iconProps.size).toBe(32)
  })
})
