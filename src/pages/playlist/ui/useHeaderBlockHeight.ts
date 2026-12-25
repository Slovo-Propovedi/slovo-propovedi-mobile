import { useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'

/**
 * Measures the hero title+description block height for the TV focus viewport trim.
 * @returns The measured block height and its layout handler.
 */
export const useHeaderBlockHeight = () => {
  const [headerBlockHeight, setHeaderBlockHeight] = useState(0)
  const handleInfoBlockLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout
    if (Number.isFinite(height)) setHeaderBlockHeight(height)
  }

  return { handleInfoBlockLayout, headerBlockHeight }
}
