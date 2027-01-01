import { useEffect } from 'react'
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

const OPEN_MS = 100
const CLOSE_MS = 180

/**
 * Fades the menu trigger out while its menu is open and back in when it closes.
 * The trigger stays mounted (layout/anchor measurement unchanged); only opacity
 * animates so the menu appears to grow from the button (iOS-style).
 * @param isOpen - Whether the trigger's menu is currently open.
 * @returns Animated opacity style to spread on the trigger wrapper.
 */
export const useMenuTriggerFade = (isOpen: boolean) => {
  const opacity = useSharedValue(isOpen ? 0 : 1)

  useEffect(() => {
    opacity.value = withTiming(isOpen ? 0 : 1, { duration: isOpen ? OPEN_MS : CLOSE_MS })
  }, [isOpen, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}
