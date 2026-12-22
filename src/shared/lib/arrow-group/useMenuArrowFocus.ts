import { reatomContext } from '@reatom/npm-react'
import { useCallback, useContext, useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { isKeyboardFocusAtom } from '../focus-visibility/isKeyboardFocus'
import { isTVPlatform } from '../tv/isTVPlatform'
import {
  focusArrowGroupNode,
  getArrowStep,
  isArrowGroupKeyEvent,
  isModifiedArrowKey,
  matchesArrowGroupNode,
  stepArrowGroupNodes,
} from './arrowGroup.lib'

const DEFAULT_MENU_ITEM_SELECTOR = '[role="menuitem"]'

const readQuerySelectorAll = (container: unknown): ((selector: string) => unknown[]) | null => {
  if (typeof container !== 'object' || container === null) return null
  if (!('querySelectorAll' in container)) return null
  const query = Reflect.get(container, 'querySelectorAll')
  if (typeof query !== 'function') return null

  return (selector: string) => {
    const result: unknown = query.call(container, selector)

    return Array.isArray(result) ? result : Array.from(result as ArrayLike<unknown>)
  }
}

/**
 * Collects the focusable members of an open menu through the DOM container.
 * @param container - Menu container node (an HTMLElement in the browser).
 * @param selector - CSS selector marking menu items.
 * @returns Ordered menu item nodes.
 */
const queryMenuItems = (
  container: unknown,
  selector: string = DEFAULT_MENU_ITEM_SELECTOR,
): unknown[] => {
  const query = readQuerySelectorAll(container)
  if (query === null) return []

  return query(selector)
}

/**
 * Web keyboard lifecycle of one open menu: focuses the first item when the menu
 * opens with keyboard modality armed (never after a pointer tap), and routes
 * Up/Down arrows between items with clamping. Tab is left to the browser.
 * @param options - Menu configuration.
 * @param options.visible - Whether the menu is currently open (mounts default true).
 * @param options.selector - CSS selector marking menu item nodes.
 * @returns Container ref and props to spread on the menu container.
 */
export const useMenuArrowFocus = ({
  selector = DEFAULT_MENU_ITEM_SELECTOR,
  visible = true,
}: {
  selector?: string
  visible?: boolean
} = {}) => {
  const containerRef = useRef<null | ViewInstance>(null)
  const ctx = useContext(reatomContext)
  // Plain components (menu primitives in unit tests) may render without a Reatom
  // provider: fall back to disarmed instead of throwing, and read the current
  // modality snapshot on every render (only the open transition evaluates it).
  const isKeyboardFocus = ctx === null ? false : isTVPlatform() || ctx.get(isKeyboardFocusAtom)
  const wasVisibleRef = useRef(false)
  const pendingFocusRef = useRef(false)

  const readItems = useCallback(() => queryMenuItems(containerRef.current, selector), [selector])

  const focusPending = useCallback(() => {
    if (!pendingFocusRef.current) return
    const first = readItems()[0]
    if (first === undefined) return
    pendingFocusRef.current = false
    focusArrowGroupNode(first)
  }, [readItems])

  // A late-mounted container (portal, animation) focuses from its ref attach:
  // no state update in the callback, so unmounting never schedules a render.
  const setContainer = useCallback(
    (node: null | ViewInstance) => {
      containerRef.current = node
      if (node === null) return
      focusPending()
    },
    [focusPending],
  )

  useEffect(() => {
    if (!visible) {
      wasVisibleRef.current = false
      pendingFocusRef.current = false
      return
    }
    if (!wasVisibleRef.current) {
      wasVisibleRef.current = true
      // Snapshot the modality on the open transition only: a later Tab/click
      // must not steal focus into an already-open menu.
      pendingFocusRef.current = isKeyboardFocus
    }
    focusPending()
  }, [focusPending, isKeyboardFocus, visible])

  const handleKeyDown = useCallback(
    (event: unknown) => {
      if (!isArrowGroupKeyEvent(event)) return
      if (isModifiedArrowKey(event)) return
      const step = getArrowStep(event.key, 'vertical')
      if (step === null) return
      const items = readItems()
      if (items.length === 0) return
      const currentIndex = items.findIndex(node => matchesArrowGroupNode(node, event.target))
      if (currentIndex < 0) return
      stepArrowGroupNodes(items, currentIndex, step, event)
    },
    [readItems],
  )

  return { containerRef, menuProps: { onKeyDown: handleKeyDown, ref: setContainer } }
}
