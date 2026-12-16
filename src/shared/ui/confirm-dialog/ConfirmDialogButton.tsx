import { forwardRef, type ReactNode } from 'react'
import { type ColorValue, StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { COLORS } from '../theme/colors'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'

export const ConfirmDialogButton = forwardRef<
  ViewInstance,
  {
    color?: ColorValue
    icon?: ReactNode
    isConfirm?: boolean
    onPress: () => void
    text: string
  }
>(({ color, icon, isConfirm, onPress, text }, ref) => {
  const { currentTheme } = useTheme()

  if (!onPress || !text) return null

  const fillColor = color ?? currentTheme.primary
  const buttonStyle = isConfirm
    ? [styles.confirmButton, { backgroundColor: fillColor }]
    : styles.cancelButton

  const textStyle = isConfirm
    ? [styles.confirmButtonText, { color: currentTheme.onPrimary }]
    : styles.cancelButtonText

  // Only the accent-filled confirm gets the contrast ring; destructive red and
  // other custom fills keep the accent ring (see docs/debt.md → Android TV).
  const focusRingVariant = isConfirm && fillColor === currentTheme.primary ? 'contrast' : undefined

  return (
    <PressableButton
      ref={ref}
      onPress={onPress}
      style={buttonStyle}
      focusRingVariant={focusRingVariant}
    >
      <View style={styles.buttonContent}>
        {icon}
        <Text style={textStyle}>{text}</Text>
      </View>
    </PressableButton>
  )
})

ConfirmDialogButton.displayName = 'ConfirmDialogButton'

const styles = StyleSheet.create({
  buttonContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    justifyContent: 'center',
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: COLORS.disabled,
    borderRadius: RADIUSES.low,
    flex: 1,
    justifyContent: 'center',
    paddingVertical: INDENTS.middle,
  },
  cancelButtonText: {
    color: COLORS.black,
    fontSize: FONT_SIZES.base,
    textAlign: 'center',
  },
  confirmButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    flex: 1,
    justifyContent: 'center',
    paddingVertical: INDENTS.middle,
  },
  confirmButtonText: {
    fontSize: FONT_SIZES.base,
    fontWeight: 'bold',
    textAlign: 'center',
  },
})
