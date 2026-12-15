import { useCallback, useRef, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { useFocusTargetRegistration } from '../../lib/list-navigation/focusTargets'

// Native ref of the entry-target wrapper: registers it in the pageList chain
// and exposes its react tag to descendants that route Down into the list.
export const useListFocusContainerTarget = () => {
  const [focusTargetId, setFocusTargetId] = useState<number | undefined>(undefined)
  const nodeRef = useRef<null | ViewInstance>(null)
  const registerPageListTarget = useFocusTargetRegistration('pageList')
  const setNativeRef = useCallback(
    (node: null | ViewInstance) => {
      nodeRef.current = node
      registerPageListTarget(node)
      const viewId = node === null ? null : findNodeHandle(node)
      setFocusTargetId(typeof viewId === 'number' ? viewId : undefined)
    },
    [registerPageListTarget],
  )

  return { focusTargetId, nodeRef, setNativeRef }
}
