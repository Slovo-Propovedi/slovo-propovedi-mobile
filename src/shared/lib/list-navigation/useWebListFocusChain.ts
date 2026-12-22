import { useCallback, useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { useWebFocusActionRegistration } from './webFocusHooks'

interface RovingNodesRef {
  current: Map<number, null | ViewInstance>
}

/**
 * Web keyboard entry point of one list: publishes the list's roving entry as
 * the `pageList` (and `sheetList` for the fullscreen sheet) focus target so
 * controls outside the list can route Down into it. Arrows inside the list
 * wrap at the ends and never consult a page chain; only Tab/Shift+Tab and the
 * page cycle leave it.
 * @param params - Chain switches of the list and its mounted roving nodes.
 * @param params.enableSheetChain - Fullscreen sheet list: also join the sheet list slot.
 * @param params.focusedIndex - Current flat roved ordinal (`-1` at rest).
 * @param params.nodesRef - Mounted DOM nodes by flat ordinal.
 */
export const useWebListFocusChain = ({
  enableSheetChain,
  focusedIndex,
  nodesRef,
}: {
  enableSheetChain: boolean
  focusedIndex: number
  nodesRef?: RovingNodesRef
}) => {
  const focusedIndexRef = useRef(focusedIndex)
  useEffect(() => {
    focusedIndexRef.current = focusedIndex
  }, [focusedIndex])

  const focusListRow = useCallback(() => {
    if (nodesRef === undefined) return false
    const current = focusedIndexRef.current
    const ordinal = current >= 0 ? current : 0
    const node = nodesRef.current.get(ordinal) ?? nodesRef.current.get(0)
    if (node === null || node === undefined) return false
    node.focus()

    return true
  }, [nodesRef])

  useWebFocusActionRegistration('pageList', focusListRow, nodesRef !== undefined)
  useWebFocusActionRegistration(
    'sheetList',
    focusListRow,
    enableSheetChain && nodesRef !== undefined,
  )

  return { focusListRow }
}
