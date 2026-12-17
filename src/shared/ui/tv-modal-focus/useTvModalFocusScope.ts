import {
  type RefObject,
  useCallback,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { type ViewInstance } from 'react-native'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import {
  type TvModalFocusNodes,
  type TvModalFocusRegister,
  type TvModalFocusRole,
} from './tvModalFocusContext'
import { EMPTY_STATE, firstNode, type RegistryState, upsertEntry } from './tvModalFocusRegistry'

/**
 * Registry and focus-claim state machine of one TV modal focus scope: tracks the
 * registered input/input-host/primary/dismiss nodes, claims the resolved target
 * after the first non-empty layout or inside a late registration, and re-claims
 * when `claimKey` changes in place; the guide fallback claim `scopeClaim` is
 * used only while an explicit target (or input/primary) is still missing.
 * @param options - Scope inputs.
 * @param options.claimKey - Identity of the resolved target; changing it re-arms the claim.
 * @param options.initialFocusRef - Explicit target, taking priority over roles.
 * @returns Role nodes, stable register callback, layout handler and guide claim flag.
 */
export const useTvModalFocusScope = ({
  claimKey,
  initialFocusRef,
}: {
  claimKey?: string
  initialFocusRef?: RefObject<null | ViewInstance>
}) => {
  const [registryState, setRegistryState] = useState<RegistryState>(EMPTY_STATE)
  const [scopeClaim, setScopeClaim] = useState(false)
  const laidOutRef = useRef(false)
  const claimedTargetRef = useRef<'scope' | null | ViewInstance>(null)
  const claimedKeyRef = useRef<string | undefined>(undefined)
  const scopeClaimRef = useRef(false)
  const registryRef = useRef(EMPTY_STATE)
  const initialFocusRefRef = useRef(initialFocusRef)
  const claimKeyRef = useRef(claimKey)

  // Latest props for the stable callbacks, synced before ref callbacks attach.
  useInsertionEffect(() => {
    initialFocusRefRef.current = initialFocusRef
    claimKeyRef.current = claimKey
  })

  const claimTarget = useCallback((target: null | ViewInstance) => {
    if (target === null) return false
    if (claimedTargetRef.current === target && claimedKeyRef.current === claimKeyRef.current)
      return false
    claimedTargetRef.current = target
    claimedKeyRef.current = claimKeyRef.current
    if (scopeClaimRef.current) {
      scopeClaimRef.current = false
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- clear the guide fallback claim once the late target is claimed
      setScopeClaim(false)
    }
    requestNativeFocus(target)
    return true
  }, [])

  const resolveTarget = useCallback((state: RegistryState) => {
    const explicit = initialFocusRefRef.current?.current ?? null
    return explicit ?? firstNode(state.input) ?? firstNode(state.primary) ?? null
  }, [])

  const register: TvModalFocusRegister = useCallback(
    (role: TvModalFocusRole, id, node) => {
      const previous = registryRef.current
      const nextList = upsertEntry(previous[role], id, node)
      if (nextList === null) return
      const nextState = { ...previous, [role]: nextList }
      registryRef.current = nextState
      setRegistryState(nextState)
      // Prompt claim: once the guide laid out, a primary/target mounting later
      // (the first tour card after its target rect lands) takes focus right
      // here instead of waiting for a render and a passive effect.
      if (laidOutRef.current) claimTarget(resolveTarget(nextState))
    },
    [claimTarget, resolveTarget],
  )

  const inputHostNode = firstNode(registryState.inputHost)
  const inputNode = firstNode(registryState.input)
  const primaryNode = firstNode(registryState.primary)
  const dismissNode = firstNode(registryState.dismiss)

  const nodes = useMemo<TvModalFocusNodes>(
    () => ({ dismissNode, inputHostNode, inputNode, primaryNode }),
    [dismissNode, inputHostNode, inputNode, primaryNode],
  )

  const claimFocus = useCallback(() => {
    const target = resolveTarget(registryRef.current)
    if (claimTarget(target)) return
    if (target !== null) return
    // An explicit target that mounts late (the tour card while its target rect
    // is still being measured) claims on registration instead of letting the
    // guide take the first focusable child.
    if (initialFocusRefRef.current !== undefined || claimedTargetRef.current !== null) return
    claimedTargetRef.current = 'scope'
    claimedKeyRef.current = claimKeyRef.current
    scopeClaimRef.current = true
    setScopeClaim(true)
  }, [claimTarget, resolveTarget])

  // Re-claim in place when the target identity changes without a new node
  // (the tour card swaps «Далее» for «Готово» on the same button).
  useLayoutEffect(() => {
    if (!laidOutRef.current) return
    claimTarget(resolveTarget(registryRef.current))
  }, [claimKey, claimTarget, initialFocusRef, inputNode, primaryNode, resolveTarget])

  const onLayout = useCallback(
    (height: number) => {
      if (laidOutRef.current || height <= 0) return
      laidOutRef.current = true
      claimFocus()
    },
    [claimFocus],
  )

  return { nodes, onLayout, register, scopeClaim }
}
