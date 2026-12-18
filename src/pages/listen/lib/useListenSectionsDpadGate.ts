import { useAction, useAtom } from '@reatom/npm-react'
import { useIsFocused } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { type ListFocusKeyTarget, useDpadListPillFallback } from 'shared/lib/list-focus-rows'
import {
  createListFocusModel,
  useDpadListFocusBack,
  useExitListOnBlur,
  useFocusTarget,
  useHeaderFocusEscapeTargets,
} from 'shared/lib/list-navigation'
import { isDpadNavigationPlatform, requestNativeFocus } from 'shared/lib/tv'
import { useSliderDpadChain } from 'shared/ui'

const ENTRY_FOCUS_DELAY_MS = 16

/**
 * Native D-pad entry gate of the «Слушать» sliders block: the wrapper is the
 * single entry target (OK enters the first slider's header, Back exits), sits
 * in the page's vertical chain (Up → top buttons, Down → mini pill) and gates
 * the inner headers/cards while closed.
 */
export const useListenSectionsDpadGate = () => {
  const model = useState(() => createListFocusModel(1))[0]
  const isEntered = useAtom(model.enteredAtom)[0]
  const containerFocused = useAtom(model.containerFocusedAtom)[0]
  const containerFocusRequest = useAtom(model.containerFocusRequestAtom)[0]
  const enter = useAction(model.enter)
  const setContainerFocused = useAction(model.setContainerFocused)
  const headerTargets = useHeaderFocusEscapeTargets()
  const miniPillTarget = useFocusTarget('miniPill')
  const chain = useSliderDpadChain()
  const isKeyPressedRef = useRef(false)

  const isFocused = useIsFocused()
  useDpadListFocusBack(model)
  useExitListOnBlur(model, isFocused)
  useDpadListPillFallback({
    enabled: isDpadNavigationPlatform(),
    isContainerFocused: containerFocused,
    isEntered,
  })

  useEffect(() => {
    if (!isEntered) return
    const timer = setTimeout(
      () => requestNativeFocus(chain.getFirstHeaderNode()),
      ENTRY_FOCUS_DELAY_MS,
    )

    return () => clearTimeout(timer)
  }, [chain, isEntered])

  const keyTarget: ListFocusKeyTarget | undefined = isDpadNavigationPlatform()
    ? {
        focusable: !isEntered,
        focusRestoreRequest: containerFocusRequest,
        hasTVPreferredFocus: !isEntered,
        nextFocusDown: miniPillTarget,
        nextFocusUp: headerTargets.up,
        onBlur: () => setContainerFocused(false),
        onFocus: () => setContainerFocused(true),
        onPressIn: () => {
          isKeyPressedRef.current = true
        },
        onPressOut: () => {
          if (!isKeyPressedRef.current) return
          isKeyPressedRef.current = false
          enter()
        },
        showFocusRing: !isEntered && containerFocused,
      }
    : undefined

  return {
    bindings: { keyTarget, onKeyDown: () => {} },
    chain,
    isEntered,
    model,
  }
}
