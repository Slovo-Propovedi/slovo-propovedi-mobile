import { ActivityIndicator, View } from 'react-native'
import { COLORS } from '../theme/colors'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { useSplashBackdropColor } from './useSplashBackdropColor'

/**
 * Fallback shown while the root route content suspends. It shares the root
 * backdrop so a held splash never reveals a bare theme-default white frame.
 * @returns Screen-filling loading indicator.
 */
export const SplashSuspenseFallback = () => {
  const { currentTheme } = useTheme()
  const backgroundColor = useSplashBackdropColor(currentTheme.background)

  return (
    <View style={{ ...styles.container, backgroundColor }}>
      <ActivityIndicator size='large' color={COLORS.primary} />
    </View>
  )
}

const styles = {
  container: {
    alignItems: 'center' as const,
    flex: 1,
    justifyContent: 'center' as const,
  },
}
