import { useCallback, useState } from 'react'
import { type SearchSelectionSpan } from './searchFieldArrowOutcome'
import { useSearchFieldTVArrows } from './useSearchFieldTVArrows'

// Controlled only to select-all once on focus or to place the caret from a TV
// arrow. The forced range is released as soon as the input reports a selection
// change (the programmatic echo or the user's tap), so the platform caret takes
// over again instead of every tap re-selecting the whole query. Blur and text
// changes clear it immediately; a refocus applies it once again.
export const useSearchBarSelection = ({
  isFocused,
  textLength,
}: {
  isFocused: boolean
  textLength: number
}) => {
  const [selection, setSelection] = useState<SearchSelectionSpan>()
  const [reportedSelection, setReportedSelection] = useState<SearchSelectionSpan>()

  const clearSelection = useCallback(() => setSelection(undefined), [])
  const selectAll = useCallback((length: number) => setSelection({ end: length, start: 0 }), [])
  const placeCaret = useCallback(
    (offset: number) => setSelection({ end: offset, start: offset }),
    [],
  )
  const reportSelection = useCallback((next: SearchSelectionSpan) => {
    setSelection(undefined)
    setReportedSelection(next)
  }, [])
  const { handleSelectionChange, setRightActionRef } = useSearchFieldTVArrows({
    isFocused,
    onPlaceCaret: placeCaret,
    onReportSelection: reportSelection,
    selection: reportedSelection,
    textLength,
  })

  return {
    clearSelection,
    handleSelectionChange,
    selectAll,
    selection,
    setRightActionRef,
  }
}
