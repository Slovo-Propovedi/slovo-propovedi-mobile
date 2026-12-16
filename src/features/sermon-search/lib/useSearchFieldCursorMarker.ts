import { useCallback, useEffect, useRef } from 'react'
import { type TextInputSelectionChangeEvent } from 'react-native'
import { type CaretEdge, isCaretAtEdge, type SearchSelectionSpan } from './searchFieldArrowOutcome'

const isSameSelection = (first: SearchSelectionSpan, second: SearchSelectionSpan): boolean =>
  first.start === second.start && first.end === second.end

/**
 * Tracks the field's reported selection for the TV arrow handler. The arrow
 * key-up arrives after the native EditText already moved the caret on key-down,
 * so a caret move to an edge without a text change records an edge marker: the
 * next key-up that finds the caret there is that same native cursor move, not
 * a boundary exit. Programmatic caret placement is expected and ignored.
 * @param params - Field state and selection reporting.
 * @param params.isActive - Whether TV arrow handling is active for the field.
 * @param params.onReportSelection - Mirrors the reported selection to the field.
 * @param params.selection - Last selection span reported by the input.
 * @param params.textLength - Current text length.
 * @returns Selection handler, latest refs and marker controls.
 */
export const useSearchFieldCursorMarker = ({
  isActive,
  onReportSelection,
  selection,
  textLength,
}: {
  isActive: boolean
  onReportSelection: (selection: SearchSelectionSpan) => void
  selection: SearchSelectionSpan | undefined
  textLength: number
}) => {
  const selectionRef = useRef(selection)
  const textLengthRef = useRef(textLength)
  const markerRef = useRef<CaretEdge | null>(null)
  const pendingCaretRef = useRef<null | number>(null)
  const baselineRef = useRef<SearchSelectionSpan | undefined>(undefined)
  const hasBaselineRef = useRef(false)
  const lastSelectionLengthRef = useRef(textLength)
  const reportRef = useRef(onReportSelection)
  const activeRef = useRef(false)

  useEffect(() => {
    activeRef.current = isActive
    selectionRef.current = selection
    textLengthRef.current = textLength
    reportRef.current = onReportSelection
  })

  useEffect(() => {
    markerRef.current = null
    pendingCaretRef.current = null
    hasBaselineRef.current = selectionRef.current !== undefined
    baselineRef.current = selectionRef.current
  }, [isActive])

  useEffect(() => {
    markerRef.current = null
  }, [textLength])

  const handleSelectionChange = useCallback((event: TextInputSelectionChangeEvent) => {
    const next = event.nativeEvent.selection
    reportRef.current(next)
    selectionRef.current = next
    const pending = pendingCaretRef.current
    if (pending !== null && next.start === pending && next.end === pending) {
      pendingCaretRef.current = null
      baselineRef.current = next
      hasBaselineRef.current = true
      lastSelectionLengthRef.current = textLengthRef.current
      markerRef.current = null
      return
    }
    const previous = baselineRef.current
    const lengthChanged = lastSelectionLengthRef.current !== textLengthRef.current
    lastSelectionLengthRef.current = textLengthRef.current
    baselineRef.current = next
    const hadBaseline = hasBaselineRef.current
    hasBaselineRef.current = true
    if (!activeRef.current || !hadBaseline || lengthChanged || previous === undefined) {
      markerRef.current = null
      return
    }
    if (isSameSelection(previous, next)) return
    if (isCaretAtEdge(next, textLengthRef.current, 'start')) markerRef.current = 'start'
    else if (isCaretAtEdge(next, textLengthRef.current, 'end')) markerRef.current = 'end'
    else markerRef.current = null
  }, [])

  const expectCaret = useCallback((offset: number) => {
    markerRef.current = null
    pendingCaretRef.current = offset
  }, [])

  const takeEdgeMarker = useCallback((edge: CaretEdge): boolean => {
    const consumed = markerRef.current === edge
    markerRef.current = null

    return consumed
  }, [])

  const clearMarker = useCallback(() => {
    markerRef.current = null
  }, [])

  return {
    clearMarker,
    expectCaret,
    handleSelectionChange,
    selectionRef,
    takeEdgeMarker,
    textLengthRef,
  }
}
