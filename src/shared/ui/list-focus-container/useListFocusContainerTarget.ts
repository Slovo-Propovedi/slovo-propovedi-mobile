import { useCallback, useRef, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { useFocusTargetRegistration } from '../../lib/list-navigation/focusTargets'
import { isDpadNavigationPlatform } from '../../lib/tv/isDpadNavigationPlatform'

// Native ref of the entry-target wrapper: registers it in the pageList chain
// and exposes its react tag to descendants that route Down into the list. An
// opt-in second slot (`sheetList`) publishes the same tag to the fullscreen
// controls chain so the sheet's bottom controls can route Up back into it.
export const useListFocusContainerTarget = (sheetListTarget = false) => {
  const [focusTargetId, setFocusTargetId] = useState<number | undefined>(undefined)
  const nodeRef = useRef<null | ViewInstance>(null)
  const registerPageListTarget = useFocusTargetRegistration('pageList')
  const registerSheetList = useFocusTargetRegistration('sheetList')
  const setNativeRef = useCallback(
    (node: null | ViewInstance) => {
      nodeRef.current = node
      // Native tags exist only on D-pad platforms; guarding here keeps a rewired
      // caller from ever handing a DOM node to findNodeHandle on web.
      if (!isDpadNavigationPlatform()) return
      registerPageListTarget(node)
      registerSheetList(sheetListTarget ? node : null)
      const viewId = node === null ? null : findNodeHandle(node)
      setFocusTargetId(typeof viewId === 'number' ? viewId : undefined)
    },
    [registerPageListTarget, registerSheetList, sheetListTarget],
  )

  return { focusTargetId, nodeRef, setNativeRef }
}
