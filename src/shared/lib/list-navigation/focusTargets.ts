import { action, atom } from '@reatom/framework'
import { useCtx } from '@reatom/npm-react'
import { useIsFocused } from 'expo-router'
import { useCallback, useEffect, useRef } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { useNodeFocusAttachment } from './useNodeFocusAttachment'

// Native focus targets forming the vertical page chain: a mount-order stack per
// slot, released by blurred screens; the newest entry owns the slot.
export type FocusTargetSlot =
  | 'miniPill'
  | 'pageAction'
  | 'pageList'
  | 'pageSearch'
  | 'pageTabs'
  | 'sheetAction'
  | 'sheetControls'
  | 'sheetList'
  | 'sheetMenu'

export type FocusTargetStacks = Record<
  FocusTargetSlot,
  { id: symbol; node: ViewInstance; viewId: number }[]
>

const EMPTY_STACKS: FocusTargetStacks = {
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

export const focusTargetStacksAtom = atom<FocusTargetStacks>(EMPTY_STACKS, 'focusTargets.stacks')
const appendTarget = action(
  (ctx, slot: FocusTargetSlot, id: symbol, viewId: number, node: ViewInstance) => {
    const stacks = ctx.get(focusTargetStacksAtom)
    focusTargetStacksAtom(ctx, {
      ...stacks,
      [slot]: [...stacks[slot], { id, node, viewId }],
    })
  },
  'focusTargets.append',
)

const removeTarget = action((ctx, slot: FocusTargetSlot, id: symbol) => {
  const stacks = ctx.get(focusTargetStacksAtom)
  const slotStack = stacks[slot]
  const nextStack = slotStack.filter(entry => entry.id !== id)
  if (nextStack.length === slotStack.length) return

  focusTargetStacksAtom(ctx, { ...stacks, [slot]: nextStack })
}, 'focusTargets.remove')

/**
 * Registers a mounted native focus target in one chain slot while its screen
 * is focused.
 * @param slot - Chain slot the target belongs to.
 * @param onNode - Called with the mounted native view when it joins the chain
 *   (or null when it leaves).
 * @returns Callback ref syncing the slot with the node lifecycle and screen focus.
 */
export const useFocusTargetRegistration = (
  slot: FocusTargetSlot,
  onNode?: (node: null | ViewInstance) => void,
): ((node: null | ViewInstance) => void) => {
  const modelCtx = useCtx()
  const isFocused = useIsFocused()
  const registrationRef = useRef<null | symbol>(null)
  const onNodeRef = useRef(onNode)
  useEffect(() => {
    onNodeRef.current = onNode
  }, [onNode])

  const detachNative = useCallback(() => {
    const id = registrationRef.current
    if (id === null) return
    removeTarget(modelCtx, slot, id)
    registrationRef.current = null
  }, [modelCtx, slot])

  const attachNative = useCallback(
    (node: ViewInstance) => {
      onNodeRef.current?.(node)
      const viewId = findNodeHandle(node)
      if (typeof viewId !== 'number') return

      const id = Symbol(slot)
      registrationRef.current = id
      appendTarget(modelCtx, slot, id, viewId, node)
    },
    [modelCtx, slot],
  )

  return useNodeFocusAttachment({
    isFocused,
    nativeAttach: attachNative,
    nativeDetach: detachNative,
    webSlot: slot,
  })
}
