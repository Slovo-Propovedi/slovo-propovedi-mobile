import Ionicons from '@expo/vector-icons/Ionicons'
import { type Href, router } from 'expo-router'
import { type ColorValue, StyleSheet } from 'react-native'
import { useHeaderFocusEscape, usePageDownFocusTarget } from 'shared/lib/list-navigation'
import { IconButton } from 'shared/ui/icon-button'
import { RADIUSES, resolveColor } from 'shared/ui/theme'

// A reloaded web page has no navigation history, so react-navigation's own
// back button never appears. This one always works, falling back to
// `fallbackRoute` (the parent of the sub-screen) when there is nowhere to go back to.
const DEFAULT_FALLBACK_ROUTE = '/more'
const DEFAULT_ICON_SIZE = 24

export const HeaderBackButton = ({
  fallbackRoute = DEFAULT_FALLBACK_ROUTE,
  iconSize = DEFAULT_ICON_SIZE,
  onPress,
  tintColor,
}: {
  fallbackRoute?: Href
  iconSize?: number
  onPress?: () => void
  tintColor?: ColorValue
}) => {
  const escapeRef = useHeaderFocusEscape('start')
  const pageDownTarget = usePageDownFocusTarget()
  const handlePress = () => {
    // Экраны проповедей передают свой «назад», который гарантированно остаётся
    // в /admin (см. useSermonScreens): headerLeft из Stack.Screen перекрывает
    // options вложенного экрана, поэтому back-кнопка живёт здесь.
    if (onPress) {
      onPress()
      return
    }

    if (router.canGoBack()) {
      router.back()
      return
    }

    router.replace(fallbackRoute)
  }

  return (
    <IconButton
      ref={escapeRef}
      onPress={handlePress}
      style={styles.container}
      accessibilityLabel='Назад'
      nextFocusDown={pageDownTarget}
      Icon={<Ionicons size={iconSize} name='chevron-back' color={resolveColor(tintColor)} />}
    />
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    flexDirection: 'row',
    height: 48,
    justifyContent: 'center',
    marginLeft: -8,
    width: 48,
  },
})
