import { action, atom } from '@reatom/framework'
import { type ViewInstance } from 'react-native'

export interface HeaderFocusEscapeEntry {
  id: symbol
  node: ViewInstance
  slot: HeaderFocusEscapeSlot
  viewId: number
}

// Which top chrome island a header control belongs to: the leading one (back)
// or the trailing one (help/actions). The focus gate maps them to the arrow
// escape routes of an unentered list.
export type HeaderFocusEscapeSlot = 'end' | 'start'

// Mount-order stack of the mounted, focused-screen header controls: the newest
// entry owns the slot, and removing it exposes the previous screen's island.
export const headerFocusEscapeEntriesAtom = atom<HeaderFocusEscapeEntry[]>(
  [],
  'headerFocusEscape.entriesAtom',
)

export const registerHeaderFocusEscape = action(
  (ctx, slot: HeaderFocusEscapeSlot, node: ViewInstance, viewId: number) => {
    const id = Symbol(slot)
    headerFocusEscapeEntriesAtom(ctx, [
      ...ctx.get(headerFocusEscapeEntriesAtom),
      { id, node, slot, viewId },
    ])
    return id
  },
  'headerFocusEscape.register',
)

export const unregisterHeaderFocusEscape = action((ctx, id: symbol) => {
  const entries = ctx.get(headerFocusEscapeEntriesAtom)
  const nextEntries = entries.filter(entry => entry.id !== id)
  if (nextEntries.length !== entries.length) headerFocusEscapeEntriesAtom(ctx, nextEntries)
}, 'headerFocusEscape.unregister')

export const lastHeaderFocusEscapeEntry = (
  entries: HeaderFocusEscapeEntry[],
  slot: HeaderFocusEscapeSlot,
): HeaderFocusEscapeEntry | undefined => {
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]
    if (entry.slot === slot) return entry
  }
  return undefined
}
