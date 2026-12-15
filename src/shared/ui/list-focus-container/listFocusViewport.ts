import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'

// On-screen bounds of the inner list container (the scrollable list's own
// viewport) relative to the ListFocusContainer wrapper. The wrapper stays the
// focus target; the ring and the hint chip draw around these bounds instead.
export interface ListFocusViewport {
  height: number
  left: number
  top: number
  width: number
}

const ListFocusViewportContext = createContext<ListFocusViewport | null>(null)

export const ListFocusViewportProvider = ListFocusViewportContext.Provider

export const useListFocusViewport = (): ListFocusViewport | null =>
  useContext(ListFocusViewportContext)

// Measures the list's own visible viewport (never the scroll content height).
// Attach `onLayout` to the list inside the container and pass `viewport` to
// ListFocusContainer; the chip reads it through the container's provider.
// `topInset` trims content rendered above the list's rows (TV list header) when
// the list cannot scroll before entry, so the ring encloses the rows only.
export const useListFocusViewportMeasurement = (topInset = 0) => {
  const [list, setList] = useState<ListFocusViewport | null>(null)
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { height, width, x, y } = event.nativeEvent.layout
    if (![height, width, x, y].every(value => Number.isFinite(value))) return

    setList(current =>
      current !== null &&
      current.left === x &&
      current.top === y &&
      current.width === width &&
      current.height === height
        ? current
        : { height, left: x, top: y, width },
    )
  }, [])
  const viewport = useMemo(() => {
    if (list === null) return null
    if (!Number.isFinite(topInset)) return list
    const inset = Math.min(Math.max(topInset, 0), list.height)

    return {
      height: list.height - inset,
      left: list.left,
      top: list.top + inset,
      width: list.width,
    }
  }, [list, topInset])

  return { onLayout, viewport }
}
