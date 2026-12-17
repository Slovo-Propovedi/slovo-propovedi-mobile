import { Platform } from 'react-native'

export const getTabA11yProps = (isActive: boolean) =>
  Platform.OS === 'web'
    ? {
        accessibilityRole: 'tab' as const,
        accessibilityState: { selected: isActive },
        'aria-selected': isActive,
      }
    : { accessibilityState: { selected: isActive } }
