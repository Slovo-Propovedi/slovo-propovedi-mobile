import { type ReactNode, type RefObject } from 'react'
import { type StyleProp, TVFocusGuideView, type ViewInstance, type ViewStyle } from 'react-native'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import {
  TvModalFocusDismissFocusableContext,
  TvModalFocusInputFocusedContext,
  TvModalFocusNodesContext,
  TvModalFocusRegisterContext,
} from './tvModalFocusContext'
import { useTvModalFocusScope } from './useTvModalFocusScope'
import { useTvModalInputFocusState } from './useTvModalInputFocusState'

/**
 * TV focus scope of one open modal: a focus guide that traps D-pad arrows inside
 * the modal and, after the first non-empty layout, claims the native focus onto
 * the resolved initial target — the explicit `initialFocusRef` when given, else
 * the first registered form input, else the first registered primary action,
 * else the first focusable control. When the modal content switches (for example
 * a list swaps to an inline create form) a newly registered input/primary takes
 * the focus once. A late registration after layout claims synchronously in the
 * registration callback itself, and a changed `claimKey` re-claims the same node
 * when the target swaps in place (for example the tour card changing «Далее» to
 * «Готово» without remounting its button). Off TV the children render untouched,
 * so web and touch layouts stay byte-identical.
 * @param root0 - Scope props.
 * @param root0.children - Modal content with its controls.
 * @param root0.claimKey - Identity of the resolved focus target; changing it
 * re-arms the claim for a target that changed without a new node.
 * @param root0.initialFocusRef - Explicit control to receive the initial focus
 * (the modal's primary action); omitted → input → primary → first focusable.
 * @param root0.style - Optional layout style for the guide wrapper.
 */
export const TvModalFocusScope = ({
  children,
  claimKey,
  initialFocusRef,
  style,
}: {
  children: ReactNode
  claimKey?: string
  initialFocusRef?: RefObject<null | ViewInstance>
  style?: StyleProp<ViewStyle>
}) => {
  const { isDismissFocusable, nodes, onLayout, register, scopeClaim } = useTvModalFocusScope({
    claimKey,
    initialFocusRef,
  })
  const inputFocusState = useTvModalInputFocusState()
  const dismissFocusable = !isTVPlatform() || isDismissFocusable

  const content = (
    <TvModalFocusRegisterContext.Provider value={register}>
      <TvModalFocusNodesContext.Provider value={nodes}>
        <TvModalFocusDismissFocusableContext.Provider value={dismissFocusable}>
          <TvModalFocusInputFocusedContext.Provider value={inputFocusState}>
            {children}
          </TvModalFocusInputFocusedContext.Provider>
        </TvModalFocusDismissFocusableContext.Provider>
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
      onLayout={event => onLayout(event.nativeEvent.layout.height)}
    >
      {content}
    </TVFocusGuideView>
  )
}
