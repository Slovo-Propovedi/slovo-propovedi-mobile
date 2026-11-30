import { useState } from 'react'

interface Selection {
  end: number
  start: number
}

// Controlled only to select-all once on focus; cleared right after a text
// change or blur so the caret behaves normally again.
export const useSearchBarSelection = () => {
  const [selection, setSelection] = useState<Selection>()

  return {
    clearSelection: () => setSelection(undefined),
    selectAll: (length: number) => setSelection({ end: length, start: 0 }),
    selection,
  }
}
