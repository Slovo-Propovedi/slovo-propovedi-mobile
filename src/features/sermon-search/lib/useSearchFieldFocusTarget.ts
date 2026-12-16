import { type RefCallback, useCallback, useEffect, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from 'shared/lib/tv'

/**
 * Captures the search field's native tag so sibling controls (mic, clear chip,
 * cancel circle, scope tabs) can route D-pad Left straight onto the input
 * instead of letting spatial search land on an invisible wrapper.
 * @param setInputRef - Existing ref callback that must still receive the node.
 * @param onFieldFocusTargetChange - Reports the captured tag upward to the host.
 * @returns The merged field ref callback and the current field tag.
 */
export const useSearchFieldFocusTarget = <T extends ViewInstance>(
  setInputRef: RefCallback<T>,
  onFieldFocusTargetChange?: (tag: number | undefined) => void,
) => {
  const [fieldFocusTarget, setFieldFocusTarget] = useState<number | undefined>(undefined)

  const setFieldRef = useCallback(
    (node: null | T) => {
      setInputRef(node)
      if (!isDpadNavigationPlatform()) return
      const tag = node === null ? null : findNodeHandle(node)
      setFieldFocusTarget(typeof tag === 'number' ? tag : undefined)
    },
    [setInputRef],
  )

  useEffect(() => {
    onFieldFocusTargetChange?.(fieldFocusTarget)
  }, [fieldFocusTarget, onFieldFocusTargetChange])

  return { fieldFocusTarget, setFieldRef }
}
