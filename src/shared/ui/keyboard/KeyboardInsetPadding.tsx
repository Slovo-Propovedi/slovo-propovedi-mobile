import { type ReactNode } from 'react'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { keyboardScrollInsetSv } from '../layout/lib/keyboardInset'

/**
 * Grows its content by the on-screen keyboard height. Placed inside a scroll
 * container (the window keeps its height under the IME — `pan` mode), it
 * creates the scroll range that lets a focused field reach above the keyboard;
 * when the keyboard hides the padding resets to zero imperatively, without a
 * hide animation. Without children it renders a pure spacer, so a list footer
 * can reserve the same range.
 * @param props - Container props.
 * @param props.children - Content to pad; omit to render a bare spacer.
 * @param props.testID - Optional test handle for the padding view.
 */
export const KeyboardInsetPadding = ({
  children,
  testID,
}: {
  children?: ReactNode
  testID?: string
}) => {
  const animatedStyle = useAnimatedStyle(() => ({ paddingBottom: keyboardScrollInsetSv.value }))

  return (
    <Animated.View testID={testID} style={animatedStyle}>
      {children}
    </Animated.View>
  )
}
