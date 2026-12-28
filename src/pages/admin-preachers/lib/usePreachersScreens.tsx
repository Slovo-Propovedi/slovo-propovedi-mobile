import { Stack } from 'expo-router'
import { useMemo } from 'react'
import { type ColorValue } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { useTheme } from 'shared/ui/theme'

const PREACHERS_FALLBACK_ROUTE = '/admin'

const PREACHER_SCREENS = [
  { name: 'preachers', title: 'Проповедники' },
  { name: 'preachers/[id]/edit', title: 'Проповедник' },
] as const

// Stable renderer: expo-router re-applies options on every identity change, and a
// fresh inline function would re-render the stack in a loop.
const renderPreachersBack = (props: { tintColor?: ColorValue }) => (
  <HeaderBackButton tintColor={props.tintColor} fallbackRoute={PREACHERS_FALLBACK_ROUTE} />
)

/**
 * Preachers routes (catalog + editor) in the `/admin` stack. The page stays a
 * thin re-export; headers live here following the covers screens pattern.
 */
export const usePreachersScreens = () => {
  const { currentTheme } = useTheme()

  return useMemo(
    () =>
      PREACHER_SCREENS.map(({ name, title }) => (
        <Stack.Screen
          key={name}
          name={name}
          options={{
            headerLeft: renderPreachersBack,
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
