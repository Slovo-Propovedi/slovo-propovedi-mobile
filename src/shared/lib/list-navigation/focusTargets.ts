import { action, atom } from '@reatom/framework'
import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'

// Native focus targets that form the vertical page chain. Each slot is a
// mount-order stack: the newest mounted control owns the slot, and unmounting
// it exposes the previous screen's control again.
export type FocusTargetSlot = 'miniPill' | 'pageAction' | 'pageList' | 'pageSearch'

type FocusTargetStacks = Record<FocusTargetSlot, { id: symbol; viewId: number }[]>

const EMPTY_STACKS: FocusTargetStacks = {
  miniPill: [],
  pageAction: [],
  pageList: [],
  pageSearch: [],
}

const focusTargetStacksAtom = atom<FocusTargetStacks>(EMPTY_STACKS, 'focusTargets.stacks')

const appendTarget = action((ctx, slot: FocusTargetSlot, id: symbol, viewId: number) => {
  const stacks = ctx.get(focusTargetStacksAtom)
  focusTargetStacksAtom(ctx, {
    ...stacks,
    [slot]: [...stacks[slot], { id, viewId }],
  })
}, 'focusTargets.append')

const removeTarget = action((ctx, slot: FocusTargetSlot, id: symbol) => {
  const stacks = ctx.get(focusTargetStacksAtom)
  const slotStack = stacks[slot]
  const nextStack = slotStack.filter(entry => entry.id !== id)
  if (nextStack.length === slotStack.length) return

  focusTargetStacksAtom(ctx, { ...stacks, [slot]: nextStack })
}, 'focusTargets.remove')

const topTarget = (stacks: FocusTargetStacks, slot: FocusTargetSlot): number | undefined => {
  const slotStack = stacks[slot]

  return slotStack.length === 0 ? undefined : slotStack[slotStack.length - 1].viewId
}

/**
 * Registers a mounted native focus target in one chain slot.
 * @param slot - Chain slot the target belongs to.
 * @param onNode - Called with the mounted native view when it joins the chain
 *   (or null when it leaves).
 * @returns A callback ref that keeps the slot in sync with the node lifecycle.
 */
export const useFocusTargetRegistration = (
  slot: FocusTargetSlot,
  onNode?: (node: null | ViewInstance) => void,
): ((node: null | ViewInstance) => void) => {
  const modelCtx = useCtx()
  const registrationRef = useRef<null | symbol>(null)
  const onNodeRef = useRef(onNode)
  useEffect(() => {
    onNodeRef.current = onNode
  })

  const detach = useCallback(() => {
    const id = registrationRef.current
    if (id !== null) {
      removeTarget(modelCtx, slot, id)
      registrationRef.current = null
    }
  }, [modelCtx, slot])

  const attach = useCallback(
    (node: null | ViewInstance) => {
      detach()
      // No native chain off D-pad platforms; web nodes reject findNodeHandle.
      if (!isDpadNavigationPlatform()) return

      onNodeRef.current?.(node)
      if (node === null) return

      const viewId = findNodeHandle(node)
      if (typeof viewId !== 'number') return

      const id = Symbol(slot)
      registrationRef.current = id
      appendTarget(modelCtx, slot, id, viewId)
    },
    [detach, modelCtx, slot],
  )

  useEffect(() => detach, [detach])

  return attach
}

/**
 * Native tag of the newest mounted target in one chain slot.
 * @param slot - Chain slot to read.
 * @returns The current target view id, or undefined when the slot is empty.
 */
export const useFocusTarget = (slot: FocusTargetSlot): number | undefined => {
  const [stacks] = useAtom(focusTargetStacksAtom)

  return topTarget(stacks, slot)
}

/**
 * Native tag the page's header/tab-bar controls and action row hand focus to:
 * the page search field when it participates in the vertical chain, otherwise
 * the action row, otherwise the page list container itself.
 */
export const usePageDownFocusTarget = (): number | undefined => {
  const [stacks] = useAtom(focusTargetStacksAtom)

  return (
    topTarget(stacks, 'pageSearch') ??
    topTarget(stacks, 'pageAction') ??
    topTarget(stacks, 'pageList')
  )
}
