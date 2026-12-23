import { type ReactNode } from 'react'
import {
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS } from '../theme/themed'
import { ModalCloseButton } from './ModalCloseButton'

/**
 * Title row shared by dialogs: the title on the left, an optional trailing
 * action, and the close X in the top-right corner. Containers that already
 * carry horizontal padding pass `isFlush` to avoid double insets.
 * @param root0 - Header props.
 * @param root0.action - Optional trailing control rendered before the close X.
 * @param root0.isCloseDisabled - Renders the close X disabled (busy dialog).
 * @param root0.isFlush - Drops the header's horizontal padding.
 * @param root0.onClose - Close handler of the X (same as Escape/cancel).
 * @param root0.style - Extra header row style.
 * @param root0.title - Dialog title text.
 * @param root0.titleStyle - Extra title text style.
 */
export const ModalHeader = ({
  action,
  isCloseDisabled = false,
  isFlush = false,
  onClose,
  style,
  title,
  titleStyle,
}: {
  action?: ReactNode
  isCloseDisabled?: boolean
  isFlush?: boolean
  onClose: () => void
  style?: StyleProp<ViewStyle>
  title: string
  titleStyle?: StyleProp<TextStyle>
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={[styles.header, isFlush && styles.flush, style]}>
      <Text style={[styles.title, { color: currentTheme.text }, titleStyle]}>{title}</Text>
      {action}
      <ModalCloseButton onPress={onClose} disabled={isCloseDisabled} />
    </View>
  )
}

const styles = StyleSheet.create({
  flush: { paddingHorizontal: 0 },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    paddingBottom: INDENTS.medium,
    paddingHorizontal: INDENTS.high,
    paddingTop: INDENTS.low,
  },
  title: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
  },
})
