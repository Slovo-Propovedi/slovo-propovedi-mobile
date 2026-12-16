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
// `horizontalInset` pulls both side edges inward: a full-bleed list (the
// fullscreen queue) draws its ring inside the scroll frame instead of flush with
// the clip, so the stroke is never cut and the band reads as padding.
export const useListFocusViewportMeasurement = (topInset = 0, horizontalInset = 0) => {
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
    const top = Number.isFinite(topInset) ? Math.min(Math.max(topInset, 0), list.height) : 0
    const side = Number.isFinite(horizontalInset)
      ? Math.min(Math.max(horizontalInset, 0), list.width / 2)
      : 0
    if (top === 0 && side === 0) return list

    return {
      height: list.height - top,
      left: list.left + side,
      top: list.top + top,
      width: list.width - side * 2,
    }
  }, [list, topInset, horizontalInset])

  return { onLayout, viewport }
}
