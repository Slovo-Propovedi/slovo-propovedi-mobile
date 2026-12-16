import { useAction, useAtom } from '@reatom/npm-react'
import { useIsFocused } from 'expo-router'
import { useCallback, useEffect, useRef } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import {
  headerFocusEscapeEntriesAtom,
  type HeaderFocusEscapeEntry,
  type HeaderFocusEscapeSlot,
  lastHeaderFocusEscapeEntry,
  registerHeaderFocusEscape,
  unregisterHeaderFocusEscape,
} from './headerFocusEscapeRegistry'

const lastEntry = (
  entries: HeaderFocusEscapeEntry[],
  slot: HeaderFocusEscapeSlot,
): HeaderFocusEscapeEntry | undefined => lastHeaderFocusEscapeEntry(entries, slot)

const lastViewId = (
  entries: HeaderFocusEscapeEntry[],
  slot: HeaderFocusEscapeSlot,
): number | undefined => lastEntry(entries, slot)?.viewId

/**
 * Native-view ids of the currently mounted header islands, for the unentered
 * list container's `nextFocus*` escape routes. The leading island handles Up
 * and Left; the trailing island handles Right; Up falls back to the trailing
 * one when a screen has no leading island.
 */
export const useHeaderFocusEscapeTargets = (): {
  left?: number
  right?: number
  up?: number
} => {
  const [entries] = useAtom(headerFocusEscapeEntriesAtom)
  const left = lastViewId(entries, 'start')
  const right = lastViewId(entries, 'end')

  return { left, right, up: left ?? right }
}

/**
 * Mounted native views of the header islands, for moving D-pad focus
 * programmatically while a search field handles its own arrow keys.
 * @param target - Which escape route to resolve; `up` prefers the leading island.
 * @returns The current header target node, or null when none is mounted.
 */
export const useHeaderFocusEscapeNode = (target: 'left' | 'right' | 'up'): null | ViewInstance => {
  const [entries] = useAtom(headerFocusEscapeEntriesAtom)
  const start = lastEntry(entries, 'start')?.node ?? null
  const end = lastEntry(entries, 'end')?.node ?? null
  if (target === 'left') return start
  if (target === 'right') return end

  return start ?? end
}

/**
 * Registers a header island control as the arrow escape target for its slot on
 * Android D-pad platforms while its screen is focused. The returned callback
 * ref attaches to the control's native view: mounted and focused, the
 * unentered list container can jump to it with `nextFocus*`, escaping the
 * viewport-sized trap straight to the header chrome. A blurred screen releases
 * its island so hidden screens never win an escape route.
 * @param slot - Header side this control belongs to.
 * @returns Callback ref for the focusable header control.
 */
export const useHeaderFocusEscape = (
  slot: HeaderFocusEscapeSlot,
): ((node: null | ViewInstance) => void) => {
  const register = useAction(registerHeaderFocusEscape)
  const unregister = useAction(unregisterHeaderFocusEscape)
  const isFocused = useIsFocused()
  const registrationRef = useRef<null | symbol>(null)
  const nodeRef = useRef<null | ViewInstance>(null)
  const isFocusedRef = useRef(isFocused)

  const detach = useCallback(() => {
    if (registrationRef.current === null) return
    unregister(registrationRef.current)
    registrationRef.current = null
  }, [unregister])

  const registerNode = useCallback(
    (node: ViewInstance) => {
      const viewId = findNodeHandle(node)
      if (typeof viewId !== 'number') return
      registrationRef.current = register(slot, node, viewId)
    },
    [register, slot],
  )

  const attach = useCallback(
    (node: null | ViewInstance) => {
      detach()
      nodeRef.current = node
      if (node === null || !isDpadNavigationPlatform() || !isFocusedRef.current) return
      registerNode(node)
    },
    [detach, registerNode],
  )

  useEffect(() => {
    isFocusedRef.current = isFocused
    const node = nodeRef.current
    if (node === null || !isDpadNavigationPlatform()) return
    if (!isFocused) {
      detach()
      return
    }
    if (registrationRef.current === null) registerNode(node)
  }, [detach, isFocused, registerNode])

  useEffect(() => detach, [detach])

  return attach
}
