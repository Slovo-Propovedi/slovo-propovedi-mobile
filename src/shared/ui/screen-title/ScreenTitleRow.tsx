import { type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { styles } from './styles'

export const ScreenTitleRow = ({
  children,
  maxFontSizeMultiplier,
  title,
}: {
  children?: ReactNode
  /** Host cap for the title font scaling in fixed-height morph rows. */
  maxFontSizeMultiplier?: number
  title: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={styles.row} testID='screen-title-row'>
      <Text
        accessibilityRole='header'
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        style={[styles.title, { color: currentTheme.text }]}
      >
        {title}
      </Text>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  )
}
