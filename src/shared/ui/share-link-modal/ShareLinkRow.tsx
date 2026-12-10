import { type ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS } from '../theme/themed'

export const ShareLinkRow = ({
  icon,
  onPress,
  text,
}: {
  icon: ReactNode
  onPress: () => void
  text: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <PressableButton onPress={onPress} style={styles.row}>
      <View style={styles.icon}>{icon}</View>
      <Text style={[styles.text, { color: currentTheme.text }]}>{text}</Text>
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  icon: { marginRight: INDENTS.low },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: INDENTS.middle,
  },
  text: { fontSize: FONT_SIZES.base },
})
