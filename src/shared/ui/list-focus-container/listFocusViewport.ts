import { createContext, useCallback, useContext, useState } from 'react'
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
export const useListFocusViewportMeasurement = () => {
  const [viewport, setViewport] = useState<ListFocusViewport | null>(null)
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { height, width, x, y } = event.nativeEvent.layout
    if (![height, width, x, y].every(value => Number.isFinite(value))) return

    setViewport(current =>
      current !== null &&
      current.left === x &&
      current.top === y &&
      current.width === width &&
      current.height === height
        ? current
        : { height, left: x, top: y, width },
    )
  }, [])

  return { onLayout, viewport }
}
