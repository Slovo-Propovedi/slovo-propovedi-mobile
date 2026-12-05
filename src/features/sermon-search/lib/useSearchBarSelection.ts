import { useState } from 'react'

interface Selection {
  end: number
  start: number
}

// Controlled only to select-all once on focus. The forced range is released as
// soon as the input reports a selection change (the programmatic echo or the
// user's tap), so the platform caret takes over again instead of every tap
// re-selecting the whole query. Blur and text changes clear it immediately; a
// refocus applies it once again.
export const useSearchBarSelection = () => {
  const [selection, setSelection] = useState<Selection>()

  return {
    clearSelection: () => setSelection(undefined),
    selectAll: (length: number) => setSelection({ end: length, start: 0 }),
    selection,
  }
}
