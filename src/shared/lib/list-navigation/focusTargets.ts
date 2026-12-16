import { action, atom } from '@reatom/framework'
import { useCtx } from '@reatom/npm-react'
import { useIsFocused } from 'expo-router'
import { useCallback, useEffect, useRef } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'

// Native focus targets that form the vertical page chain. Each slot is a mount-order
// stack from the focused screen (blurred screens release their slots): the newest
// entry owns the slot, and unmounting exposes the previous one.
export type FocusTargetSlot =
  | 'miniPill'
  | 'pageAction'
  | 'pageList'
  | 'pageSearch'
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
 * @returns A callback ref that keeps the slot in sync with the node lifecycle
 *   and with the registering screen's focus state.
 */
export const useFocusTargetRegistration = (
  slot: FocusTargetSlot,
  onNode?: (node: null | ViewInstance) => void,
): ((node: null | ViewInstance) => void) => {
  const modelCtx = useCtx()
  const isFocused = useIsFocused()
  const registrationRef = useRef<null | symbol>(null)
  const nodeRef = useRef<null | ViewInstance>(null)
  const isFocusedRef = useRef(isFocused)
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

  const registerNode = useCallback(
    (node: ViewInstance) => {
      const viewId = findNodeHandle(node)
      if (typeof viewId !== 'number') return

      const id = Symbol(slot)
      registrationRef.current = id
      appendTarget(modelCtx, slot, id, viewId, node)
    },
    [modelCtx, slot],
  )

  const attach = useCallback(
    (node: null | ViewInstance) => {
      detach()
      nodeRef.current = node
      // No native chain off D-pad platforms; web nodes reject findNodeHandle.
      if (!isDpadNavigationPlatform()) return

      onNodeRef.current?.(node)
      if (node === null || !isFocusedRef.current) return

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
