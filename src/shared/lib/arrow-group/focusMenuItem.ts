import { Platform } from 'react-native'
import { focusArrowGroupNode } from './arrowGroup.lib'

const scrollNodeIntoView = (node: unknown): void => {
  if (typeof node !== 'object' || node === null || !('scrollIntoView' in node)) return
  const scrollIntoView = Reflect.get(node, 'scrollIntoView')
  if (typeof scrollIntoView !== 'function') return
  scrollIntoView.call(node, { block: 'nearest' })
}

/**
 * Focuses a menu item and, on web, scrolls it into view with the nearest-edge
 * policy so a height-capped menu follows keyboard focus without jumping when
 * the item is already fully visible. TV/native focus scrolls natively.
 * @param node - Registered menu item node.
 * @returns True when focus was requested.
 */
export const focusMenuItem = (node: unknown): boolean => {
  if (!focusArrowGroupNode(node)) return false
  if (Platform.OS === 'web') scrollNodeIntoView(node)

  return true
}
