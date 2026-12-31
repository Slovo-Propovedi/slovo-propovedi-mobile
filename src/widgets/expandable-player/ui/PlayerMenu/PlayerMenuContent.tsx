import { type ReactNode } from 'react'
import { type LayoutChangeEvent, View, type ViewInstance } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { styles } from './PlayerMenu.styles'

export const PlayerMenuContent = ({
  accessibilityRole,
  children,
  menuProps,
  onLayout,
}: {
  accessibilityRole?: 'menu'
  children: ReactNode
  menuProps?: {
    onKeyDown: (event: unknown) => void
    ref: (node: null | ViewInstance) => void
  }
  onLayout?: (event: LayoutChangeEvent) => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <View
      {...menuProps}
      onLayout={onLayout}
      accessibilityRole={accessibilityRole}
      style={[styles.menuContainer, { backgroundColor: currentTheme.surface }]}
    >
      {children}
    </View>
  )
}
