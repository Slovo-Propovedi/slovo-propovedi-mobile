import { forwardRef, type ReactNode } from 'react'
import { StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS } from '../theme/themed'

interface ShareLinkRowProps {
  icon: ReactNode
  onPress: () => void
  text: string
}

export const ShareLinkRow = forwardRef<ViewInstance, ShareLinkRowProps>(
  ({ icon, onPress, text }, ref) => {
    const { currentTheme } = useTheme()

    return (
      <PressableButton ref={ref} onPress={onPress} style={styles.row}>
        <View style={styles.icon}>{icon}</View>
        <Text style={[styles.text, { color: currentTheme.text }]}>{text}</Text>
      </PressableButton>
    )
  },
)
ShareLinkRow.displayName = 'ShareLinkRow'

const styles = StyleSheet.create({
  icon: { marginRight: INDENTS.low },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: INDENTS.middle,
  },
  text: { fontSize: FONT_SIZES.base },
})
