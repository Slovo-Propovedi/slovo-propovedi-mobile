import { fireEvent, render, screen } from '@testing-library/react-native'
import { createRef } from 'react'
import { StyleSheet, Text, type ViewInstance } from 'react-native'
import { MenuTrigger } from './MenuTrigger'

const LABEL = 'Меню плеера'

const renderTrigger = ({
  isOpen = false,
  onPress = jest.fn(),
}: {
  isOpen?: boolean
  onPress?: jest.Mock
} = {}) =>
  render(
    <MenuTrigger
      isOpen={isOpen}
      onPress={onPress}
      Icon={<Text>⋯</Text>}
      accessibilityLabel={LABEL}
    />,
  )

const buttonStyle = () => StyleSheet.flatten(screen.getByLabelText(LABEL).props.style as never)

describe('<MenuTrigger>', () => {
  test('renders the icon on a transparent backdrop in the button state', async () => {
    await renderTrigger()

    expect(screen.getByText('⋯')).toBeTruthy()
    // The button state is an icon floating on a transparent backdrop: no solid
    // circle and no glass chip (one surface grows later from the menu bubble).
    expect(buttonStyle()).toMatchObject({ backgroundColor: 'transparent' })
  })

  test('keeps the backdrop transparent while the menu is open (no white circle)', async () => {
    await renderTrigger({ isOpen: true })

    expect(buttonStyle()).toMatchObject({ backgroundColor: 'transparent' })
  })

  test('calls onPress when pressed', async () => {
    const onPress = jest.fn()
    await renderTrigger({ onPress })

    fireEvent.press(screen.getByLabelText(LABEL))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('fades the trigger out while its menu is open', async () => {
    const { rerender } = await renderTrigger({ isOpen: false })

    const wrapperOpacity = () => {
      const button = screen.getByLabelText(LABEL)
      const parent = button.parent

      return StyleSheet.flatten(parent?.props.style as never)?.opacity
    }

    expect(wrapperOpacity()).toBe(1)

    await rerender(
      <MenuTrigger isOpen onPress={jest.fn()} Icon={<Text>⋯</Text>} accessibilityLabel={LABEL} />,
    )

    expect(wrapperOpacity()).toBe(0)
  })

  test('forwards the button ref and D-pad focus routes to the trigger button', async () => {
    const buttonRef = createRef<ViewInstance>()
    const focusRef = jest.fn()
    await render(
      <MenuTrigger
        isOpen={false}
        onPress={jest.fn()}
        Icon={<Text>⋯</Text>}
        buttonRef={buttonRef}
        accessibilityLabel={LABEL}
        dpadFocus={{ nextFocusDown: 11, nextFocusUp: 22, ref: focusRef }}
      />,
    )

    const button = screen.getByLabelText(LABEL)
    expect(button.props.nextFocusDown).toBe(11)
    expect(button.props.nextFocusUp).toBe(22)
    expect(focusRef).toHaveBeenCalled()
    expect(buttonRef.current).toBeTruthy()
  })
})
