import { useEffect } from 'react'
import { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import {
  MENU_CLOSE_TRIGGER_FADE_DELAY_MS,
  MENU_CLOSE_TRIGGER_FADE_MS,
  MENU_OPEN_TRIGGER_FADE_DELAY_MS,
  MENU_OPEN_TRIGGER_FADE_MS,
} from './menuConstants'

/**
 * Fades the menu trigger out while its menu is open and back in when it closes.
 * The trigger stays mounted (layout/anchor measurement unchanged); only opacity
 * animates so the menu appears to grow from the button (iOS-style). On open the
 * button stays visible until the bubble covers it, then dissolves underneath;
 * on close it reappears as the collapsing bubble reaches it. TV skips the fade.
 * @param isOpen - Whether the trigger's menu is currently open.
 * @returns Animated opacity style to spread on the trigger wrapper.
 */
export const useMenuTriggerFade = (isOpen: boolean) => {
  const isTV = isTVPlatform()
  const opacity = useSharedValue(isOpen ? 0 : 1)

  useEffect(() => {
    const target = isOpen ? 0 : 1
    if (isTV) {
      opacity.value = target
      return
    }
    opacity.value = withDelay(
      isOpen ? MENU_OPEN_TRIGGER_FADE_DELAY_MS : MENU_CLOSE_TRIGGER_FADE_DELAY_MS,
      withTiming(target, {
        duration: isOpen ? MENU_OPEN_TRIGGER_FADE_MS : MENU_CLOSE_TRIGGER_FADE_MS,
      }),
    )
  }, [isOpen, isTV, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}
