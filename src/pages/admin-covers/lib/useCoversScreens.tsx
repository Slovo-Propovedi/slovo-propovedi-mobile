import { Stack } from 'expo-router'
import { useMemo } from 'react'
import { type ColorValue } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { useTheme } from 'shared/ui/theme'

const COVERS_FALLBACK_ROUTE = '/admin'

const COVER_SCREENS = [
  { name: 'covers', title: 'Обложки' },
  { name: 'covers/[id]/edit', title: 'Обложка' },
] as const

// Stable renderer: expo-router re-applies options on every identity change, and a
// fresh inline function would re-render the stack in a loop.
const renderCoversBack = (props: { tintColor?: ColorValue }) => (
  <HeaderBackButton tintColor={props.tintColor} fallbackRoute={COVERS_FALLBACK_ROUTE} />
)

/**
 * Covers routes (catalog + edit) in the `/admin` stack. The page stays a thin
 * re-export; headers live here following the sermon screens pattern.
 */
export const useCoversScreens = () => {
  const { currentTheme } = useTheme()

  return useMemo(
    () =>
      COVER_SCREENS.map(({ name, title }) => (
        <Stack.Screen
          key={name}
          name={name}
          options={{
            headerLeft: renderCoversBack,
            headerShown: true,
            headerStyle: { backgroundColor: currentTheme.background },
            headerTintColor: currentTheme.text,
            headerTitleStyle: { color: currentTheme.text },
            title,
          }}
        />
      )),
    [currentTheme],
  )
}
