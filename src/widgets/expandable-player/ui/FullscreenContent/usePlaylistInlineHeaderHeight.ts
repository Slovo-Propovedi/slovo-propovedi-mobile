import { useCallback, useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'

/**
 * Measures the two cells that sit above the queue rows inside the inline list
 * (the compact cover/info block and the sticky playlist header band) so the TV
 * focus viewport can trim exactly their runtime height on the closed list.
 * @returns Layout handlers for both header cells and their summed height.
 */
export const usePlaylistInlineHeaderHeight = () => {
  const [coverHeight, setCoverHeight] = useState(0)
  const [bandHeight, setBandHeight] = useState(0)
  const handleCoverLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout
    if (!Number.isFinite(height)) return
    setCoverHeight(current => (current === height ? current : height))
  }, [])
  const handleBandLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout
    if (!Number.isFinite(height)) return
    setBandHeight(current => (current === height ? current : height))
  }, [])

  return { handleBandLayout, handleCoverLayout, headerBlockHeight: coverHeight + bandHeight }
}
