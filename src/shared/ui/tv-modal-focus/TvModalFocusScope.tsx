import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { type StyleProp, TVFocusGuideView, type ViewInstance, type ViewStyle } from 'react-native'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import {
  TvModalFocusInputFocusedContext,
  type TvModalFocusNodes,
  TvModalFocusNodesContext,
  TvModalFocusRegisterContext,
  type TvModalFocusRole,
} from './tvModalFocusContext'
import { EMPTY_STATE, firstNode, type RegistryState, upsertEntry } from './tvModalFocusRegistry'
import { useTvModalInputFocusState } from './useTvModalInputFocusState'

/**
 * TV focus scope of one open modal: a focus guide that traps D-pad arrows inside
 * the modal and, after the first non-empty layout, claims the native focus onto
 * the resolved initial target — the explicit `initialFocusRef` when given, else
 * the first registered form input, else the first registered primary action,
 * else the first focusable control. When the modal content switches (for example
 * a list swaps to an inline create form) a newly registered input/primary takes
 * the focus once. Off TV the children render untouched, so web and touch
 * layouts stay byte-identical.
 * @param root0 - Scope props.
 * @param root0.children - Modal content with its controls.
 * @param root0.initialFocusRef - Explicit control to receive the initial focus
 * (the modal's primary action); omitted → input → primary → first focusable.
 * @param root0.style - Optional layout style for the guide wrapper.
 */
export const TvModalFocusScope = ({
  children,
  initialFocusRef,
  style,
}: {
  children: ReactNode
  initialFocusRef?: RefObject<null | ViewInstance>
  style?: StyleProp<ViewStyle>
}) => {
  const [registryState, setRegistryState] = useState<RegistryState>(EMPTY_STATE)
  const [scopeClaim, setScopeClaim] = useState(false)
  const laidOutRef = useRef(false)
  const claimedTargetRef = useRef<'scope' | null | ViewInstance>(null)
  const inputFocusState = useTvModalInputFocusState()

  const register = useCallback((role: TvModalFocusRole, id: symbol, node: null | ViewInstance) => {
    setRegistryState(previous => {
      const nextList = upsertEntry(previous[role], id, node)
      if (nextList === null) return previous
      return { ...previous, [role]: nextList }
    })
  }, [])

  const inputNode = firstNode(registryState.input)
  const primaryNode = firstNode(registryState.primary)
  const dismissNode = firstNode(registryState.dismiss)

  const nodes = useMemo<TvModalFocusNodes>(
    () => ({ dismissNode, inputNode, primaryNode }),
    [dismissNode, inputNode, primaryNode],
  )

  const claimFocus = useCallback(() => {
    const target = initialFocusRef?.current ?? inputNode ?? primaryNode ?? null
    if (target !== null) {
      if (claimedTargetRef.current === target) return
      claimedTargetRef.current = target
      setScopeClaim(false)
      requestNativeFocus(target)
      return
    }
    // An explicit target that mounts late (e.g. the tour card while its target
    // rect is still being measured) claims when it registers instead of letting
    // the guide take the first focusable child.
    if (initialFocusRef !== undefined || claimedTargetRef.current !== null) return
    claimedTargetRef.current = 'scope'
    setScopeClaim(true)
  }, [initialFocusRef, inputNode, primaryNode])

  useEffect(() => {
    if (!laidOutRef.current) return
    const target = initialFocusRef?.current ?? inputNode ?? primaryNode ?? null
    if (target === null || claimedTargetRef.current === target) return
    claimedTargetRef.current = target
    // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- clear the guide fallback claim once the late explicit target is claimed
    setScopeClaim(false)
    requestNativeFocus(target)
  }, [initialFocusRef, inputNode, primaryNode])

  const content = (
    <TvModalFocusRegisterContext.Provider value={register}>
      <TvModalFocusNodesContext.Provider value={nodes}>
        <TvModalFocusInputFocusedContext.Provider value={inputFocusState}>
          {children}
        </TvModalFocusInputFocusedContext.Provider>
      </TvModalFocusNodesContext.Provider>
    </TvModalFocusRegisterContext.Provider>
  )

  if (!isTVPlatform()) return content

  return (
    <TVFocusGuideView
      autoFocus
      trapFocusUp
      style={style}
      trapFocusDown
      trapFocusLeft
      trapFocusRight
      hasTVPreferredFocus={scopeClaim}
      onLayout={event => {
        if (laidOutRef.current || event.nativeEvent.layout.height <= 0) return
        laidOutRef.current = true
        claimFocus()
      }}
    >
      {content}
    </TVFocusGuideView>
  )
}
