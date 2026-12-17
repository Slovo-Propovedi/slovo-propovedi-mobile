import { useCallback, useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { useWebFocusAction, useWebFocusActionRegistration } from './webFocusHooks'

const tryFocus = (action: (() => boolean) | null): boolean => action !== null && action()

interface RovingNodesRef {
  current: Map<number, null | ViewInstance>
}

/**
 * Web keyboard chain bindings of one list: the automatic escape targets above
 * and below (the same priority as the native D-pad container) and the list's
 * own entry point for controls that route Down into it.
 * @param params - Chain switches of the list and its mounted roving nodes.
 * @param params.enableHeaderFocusEscape - Page lists: join header/categories/action/pill chain.
 * @param params.enableSheetChain - Fullscreen sheet list: join sheet chrome/controls chain.
 * @param params.focusedIndex - Current flat roved ordinal (`-1` at rest).
 * @param params.nodesRef - Mounted DOM nodes by flat ordinal.
 */
export const useWebListFocusChain = ({
  enableHeaderFocusEscape,
  enableSheetChain,
  focusedIndex,
  nodesRef,
}: {
  enableHeaderFocusEscape: boolean
  enableSheetChain: boolean
  focusedIndex: number
  nodesRef?: RovingNodesRef
}) => {
  const sheetMenu = useWebFocusAction('sheetMenu')
  const sheetAction = useWebFocusAction('sheetAction')
  const sheetControls = useWebFocusAction('sheetControls')
  const pageAction = useWebFocusAction('pageAction')
  const pageTabs = useWebFocusAction('pageTabs')
  const pageSearch = useWebFocusAction('pageSearch')
  const headerStart = useWebFocusAction('headerStart')
  const headerEnd = useWebFocusAction('headerEnd')
  const miniPill = useWebFocusAction('miniPill')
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

  const focusAbove = useCallback(() => {
    if (enableSheetChain) return tryFocus(sheetMenu) || tryFocus(sheetAction)
    if (!enableHeaderFocusEscape) return false

    return (
      tryFocus(pageAction) ||
      tryFocus(pageTabs) ||
      tryFocus(pageSearch) ||
      tryFocus(headerStart) ||
      tryFocus(headerEnd)
    )
  }, [
    enableHeaderFocusEscape,
    enableSheetChain,
    headerEnd,
    headerStart,
    pageAction,
    pageSearch,
    pageTabs,
    sheetAction,
    sheetMenu,
  ])

  const focusBelow = useCallback(() => {
    if (enableSheetChain) return tryFocus(sheetControls) || tryFocus(miniPill)

    return tryFocus(miniPill)
  }, [enableSheetChain, miniPill, sheetControls])

  return { focusAbove, focusBelow }
}
