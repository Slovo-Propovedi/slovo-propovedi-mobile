import { useCallback, useRef, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { useFocusTargetRegistration } from '../../lib/list-navigation/focusTargets'
import { isDpadNavigationPlatform } from '../../lib/tv/isDpadNavigationPlatform'

// Native ref of the entry-target wrapper: registers it in the pageList chain
// and exposes its react tag to descendants that route Down into the list.
export const useListFocusContainerTarget = () => {
  const [focusTargetId, setFocusTargetId] = useState<number | undefined>(undefined)
  const nodeRef = useRef<null | ViewInstance>(null)
  const registerPageListTarget = useFocusTargetRegistration('pageList')
  const setNativeRef = useCallback(
    (node: null | ViewInstance) => {
      nodeRef.current = node
      // Native tags exist only on D-pad platforms; guarding here keeps a rewired
      // caller from ever handing a DOM node to findNodeHandle on web.
      if (!isDpadNavigationPlatform()) return
      registerPageListTarget(node)
      const viewId = node === null ? null : findNodeHandle(node)
      setFocusTargetId(typeof viewId === 'number' ? viewId : undefined)
    },
    [registerPageListTarget],
  )

  return { focusTargetId, nodeRef, setNativeRef }
}
