import { action, atom } from '@reatom/framework'
import { type FocusTargetSlot } from './focusTargets'

export type WebFocusSlot = 'headerEnd' | 'headerStart' | FocusTargetSlot

interface WebFocusEntry {
  focus: () => boolean
  id: symbol
}

type WebFocusStacks = Record<WebFocusSlot, WebFocusEntry[]>

const EMPTY_STACKS: WebFocusStacks = {
  headerEnd: [],
  headerStart: [],
  miniPill: [],
  pageAction: [],
  pageList: [],
  pageSearch: [],
  pageTabs: [],
  sheetAction: [],
  sheetControls: [],
  sheetList: [],
  sheetMenu: [],
}

// Web-only focus targets of the page/sheet vertical chains. Native keeps its
// react-tag registry (`focusTargets`); the web keyboard model needs callables
// instead of tags because the DOM focus call is the whole route.
export const webFocusStacksAtom = atom<WebFocusStacks>(EMPTY_STACKS, 'webFocusChain.stacks')

export const appendWebFocus = action(
  (ctx, slot: WebFocusSlot, id: symbol, focus: () => boolean) => {
    const stacks = ctx.get(webFocusStacksAtom)
    webFocusStacksAtom(ctx, { ...stacks, [slot]: [...stacks[slot], { focus, id }] })
  },
  'webFocusChain.append',
)

export const removeWebFocus = action((ctx, slot: WebFocusSlot, id: symbol) => {
  const stacks = ctx.get(webFocusStacksAtom)
  const slotStack = stacks[slot]
  const nextStack = slotStack.filter(entry => entry.id !== id)
  if (nextStack.length === slotStack.length) return

  webFocusStacksAtom(ctx, { ...stacks, [slot]: nextStack })
}, 'webFocusChain.remove')

export const topWebFocus = (stacks: WebFocusStacks, slot: WebFocusSlot): (() => boolean) | null => {
  const slotStack = stacks[slot]

  return slotStack.length === 0 ? null : slotStack[slotStack.length - 1].focus
}
