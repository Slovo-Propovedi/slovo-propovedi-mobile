import { type PropsWithChildren } from 'react'
import { type ColorValue, StyleSheet, View } from 'react-native'
import { INDENTS } from 'shared/ui/theme'
import { HelpHeaderButton } from './HelpHeaderButton'

export const OnboardingHelpRow = ({
  children,
  iconSize,
  tintColor,
}: PropsWithChildren<{ iconSize?: number; tintColor?: ColorValue }>) => (
  <View testID='header-cluster' style={styles.row}>
    <HelpHeaderButton iconSize={iconSize} tintColor={tintColor} />
    {children}
  </View>
)

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
  },
})
