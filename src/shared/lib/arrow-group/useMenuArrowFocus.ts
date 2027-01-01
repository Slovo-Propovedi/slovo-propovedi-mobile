import { reatomContext } from '@reatom/npm-react'
import { useCallback, useContext, useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { isKeyboardFocusAtom } from '../focus-visibility/isKeyboardFocus'
import { isTVPlatform } from '../tv/isTVPlatform'
import {
  consumeArrowGroupKeyEvent,
  isArrowGroupKeyEvent,
  isModifiedArrowKey,
  matchesArrowGroupNode,
} from './arrowGroup.lib'
import { queryDomNodes } from './domQuery'
import { focusMenuItem } from './focusMenuItem'
import { resolveMenuArrowMove, resolveMenuTabMove } from './menuArrowFocus.lib'

const DEFAULT_MENU_ITEM_SELECTOR = '[role="menuitem"]'

/**
 * Web keyboard lifecycle of one open menu: focuses the first item when the menu
 * opens with keyboard modality armed (never after a pointer tap), and routes
 * arrows across the menu's 2D order (primary grid Left/Right, vertical Up/Down
 * bridging grid and section rows; flat vertical wrap without a grid), and
 * cycles Tab / Shift+Tab over the flattened item order with wrap at both ends
 * so keyboard focus never leaves the open menu.
 * @param options - Menu configuration.
 * @param options.gridCount - Leading menuitem nodes forming the primary grid row.
 * @param options.onBlockedArrow - Called with the key direction when Up/Down
 * cannot move the focus (the menu item is already at that edge).
 * @param options.visible - Whether the menu is currently open (mounts default true).
 * @param options.selector - CSS selector marking menu item nodes.
 * @returns Container ref and props to spread on the menu container.
 */
export const useMenuArrowFocus = ({
  gridCount = 0,
  onBlockedArrow,
  selector = DEFAULT_MENU_ITEM_SELECTOR,
  visible = true,
}: {
  gridCount?: number
  onBlockedArrow?: (direction: 'down' | 'up') => void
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

  const readItems = useCallback(() => queryDomNodes(containerRef.current, selector), [selector])

  const focusPending = useCallback(() => {
    if (!pendingFocusRef.current) return
    const first = readItems()[0]
    if (first === undefined) return
    pendingFocusRef.current = false
    focusMenuItem(first)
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
      const items = readItems()
      if (items.length === 0) return
      const currentIndex = items.findIndex(node => matchesArrowGroupNode(node, event.target))
      if (currentIndex < 0) return
      if (event.key === 'Tab') {
        const targetIndex = resolveMenuTabMove({
          currentIndex,
          itemCount: items.length,
          shiftKey: event.shiftKey === true,
        })
        if (targetIndex === null) return
        if (targetIndex !== currentIndex) focusMenuItem(items[targetIndex])
        consumeArrowGroupKeyEvent(event)

        return
      }
      const outcome = resolveMenuArrowMove({
        currentIndex,
        gridCount,
        itemCount: items.length,
        key: event.key,
      })
      if (outcome === null) return
      if (outcome.targetIndex !== currentIndex) focusMenuItem(items[outcome.targetIndex])
      consumeArrowGroupKeyEvent(event)
      if (outcome.blockedDirection !== null) onBlockedArrow?.(outcome.blockedDirection)
    },
    [gridCount, onBlockedArrow, readItems],
  )

  return { containerRef, menuProps: { onKeyDown: handleKeyDown, ref: setContainer } }
}
