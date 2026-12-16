import { action, atom } from '@reatom/framework'
import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'

// Which top chrome island a header control belongs to: the leading one (back)
// or the trailing one (help/actions). The focus gate maps them to the arrow
// escape routes of an unentered list.
export type HeaderFocusEscapeSlot = 'end' | 'start'

interface HeaderFocusEscapeEntry {
  id: symbol
  node: ViewInstance
  slot: HeaderFocusEscapeSlot
  viewId: number
}

// Mount-order stack: every screen's native header stays mounted in the stack,
// and the newest mounted control is the active screen's target; popping
// unmounts it and exposes the previous screen's island again.
const entriesAtom = atom<HeaderFocusEscapeEntry[]>([], 'headerFocusEscape.entriesAtom')

const registerHeaderFocusEscape = action(
  (ctx, slot: HeaderFocusEscapeSlot, node: ViewInstance, viewId: number) => {
    const id = Symbol(slot)
    entriesAtom(ctx, [...ctx.get(entriesAtom), { id, node, slot, viewId }])
    return id
  },
  'headerFocusEscape.register',
)

const unregisterHeaderFocusEscape = action((ctx, id: symbol) => {
  const entries = ctx.get(entriesAtom)
  const nextEntries = entries.filter(entry => entry.id !== id)
  if (nextEntries.length !== entries.length) entriesAtom(ctx, nextEntries)
}, 'headerFocusEscape.unregister')

const lastEntry = (
  entries: HeaderFocusEscapeEntry[],
  slot: HeaderFocusEscapeSlot,
): HeaderFocusEscapeEntry | undefined => {
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]
    if (entry.slot === slot) return entry
  }
  return undefined
}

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
  const [entries] = useAtom(entriesAtom)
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
  const [entries] = useAtom(entriesAtom)
  const start = lastEntry(entries, 'start')?.node ?? null
  const end = lastEntry(entries, 'end')?.node ?? null
  if (target === 'left') return start
  if (target === 'right') return end

  return start ?? end
}

/**
 * Registers a header island control as the arrow escape target for its slot on
 * Android D-pad platforms. The returned callback ref attaches to the control's
 * native view: while mounted, the unentered list container can jump to it with
 * `nextFocus*`, escaping the viewport-sized trap straight to the header chrome.
 * @param slot - Header side this control belongs to.
 * @returns Callback ref for the focusable header control.
 */
export const useHeaderFocusEscape = (
  slot: HeaderFocusEscapeSlot,
): ((node: null | ViewInstance) => void) => {
  const register = useAction(registerHeaderFocusEscape)
  const unregister = useAction(unregisterHeaderFocusEscape)
  const registrationRef = useRef<null | symbol>(null)

  const detach = useCallback(() => {
    if (registrationRef.current === null) return
    unregister(registrationRef.current)
    registrationRef.current = null
  }, [unregister])

  const attach = useCallback(
    (node: null | ViewInstance) => {
      detach()
      if (node === null || !isDpadNavigationPlatform()) return
      const viewId = findNodeHandle(node)
      if (typeof viewId !== 'number') return
      registrationRef.current = register(slot, node, viewId)
    },
    [detach, register, slot],
  )

  useEffect(() => detach, [detach])

  return attach
}
