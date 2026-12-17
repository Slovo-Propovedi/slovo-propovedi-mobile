import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent, type ViewInstance } from 'react-native'
import { useFocusTargetNode, useHeaderFocusEscapeNode } from 'shared/lib/list-navigation'
import { isDpadNavigationPlatform, useTVKeyEvents } from 'shared/lib/tv'
import {
  type CaretEdge,
  type FieldArrowDirection,
  resolveSearchFieldArrowOutcome,
  type SearchSelectionSpan,
} from './searchFieldArrowOutcome'
import { tryLeaveSearchField } from './tryLeaveSearchField'
import { useSearchFieldCursorMarker } from './useSearchFieldCursorMarker'

const KEY_ACTION_UP = 1

const ARROW_DIRECTIONS: Record<string, FieldArrowDirection | undefined> = {
  down: 'down',
  longDown: 'down',
  longRight: 'right',
  longUp: 'up',
  right: 'right',
  up: 'up',
}

/**
 * D-pad arrow handling of a focused search field on Android. Up/Down walk the
 * caret to the start/end and leave through the page chain once it is already
 * there; Right lets native move the cursor and leaves from the end of the text
 * to the trailing action button (mic on an empty query, clear chip otherwise).
 * Left stays native.
 * @param params - Field state, caret control and selection reporting.
 * @param params.isFocused - Whether the input currently owns native focus.
 * @param params.onPlaceCaret - Places the controlled caret at an offset.
 * @param params.onReportSelection - Mirrors the reported selection to the field.
 * @param params.selection - Last selection span reported by the input.
 * @param params.textLength - Current text length.
 * @returns Selection-change handler for the input and the trailing action ref callback.
 */
export const useSearchFieldTVArrows = ({
  isFocused,
  onPlaceCaret,
  onReportSelection,
  selection,
  textLength,
}: {
  isFocused: boolean
  onPlaceCaret: (offset: number) => void
  onReportSelection: (selection: SearchSelectionSpan) => void
  selection: SearchSelectionSpan | undefined
  textLength: number
}) => {
  const rightActionNodeRef = useRef<null | ViewInstance>(null)
  const setRightActionRef = useCallback((node: null | ViewInstance) => {
    rightActionNodeRef.current = node
  }, [])
  const upTarget = useHeaderFocusEscapeNode('up')
  const pageTabsTarget = useFocusTargetNode('pageTabs')
  const pageActionTarget = useFocusTargetNode('pageAction')
  const pageListTarget = useFocusTargetNode('pageList')
  const downTarget = pageTabsTarget ?? pageActionTarget ?? pageListTarget
  const isActive = isDpadNavigationPlatform() && isFocused
  const isActiveRef = useRef(false)
  const placeCaretRef = useRef(onPlaceCaret)
  const targetsRef = useRef({ down: downTarget, up: upTarget })
  const {
    clearMarker,
    expectCaret,
    handleSelectionChange,
    selectionRef,
    takeEdgeMarker,
    textLengthRef,
  } = useSearchFieldCursorMarker({ isActive, onReportSelection, selection, textLength })

  useEffect(() => {
    isActiveRef.current = isActive
    placeCaretRef.current = onPlaceCaret
    targetsRef.current = { down: downTarget, up: upTarget }
  })

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (!isActiveRef.current) return
      if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
      const direction = ARROW_DIRECTIONS[event.eventType]
      if (direction === undefined) return

      const currentLength = textLengthRef.current
      const outcome = resolveSearchFieldArrowOutcome(direction, selectionRef.current, currentLength)
      if (outcome === 'none') {
        clearMarker()
        return
      }
      const exitEdge: CaretEdge = direction === 'up' ? 'start' : 'end'
      if (outcome === 'leave') {
        tryLeaveSearchField({
          direction,
          exitEdge,
          rightActionNode: rightActionNodeRef.current,
          takeEdgeMarker,
          targets: targetsRef.current,
        })
        return
      }
      const offset = outcome === 'move-to-start' ? 0 : currentLength
      expectCaret(offset)
      selectionRef.current = { end: offset, start: offset }
      placeCaretRef.current(offset)
    },
    [clearMarker, expectCaret, selectionRef, takeEdgeMarker, textLengthRef],
  )

  useTVKeyEvents(handleTVEvent)

  return { handleSelectionChange, setRightActionRef }
}
