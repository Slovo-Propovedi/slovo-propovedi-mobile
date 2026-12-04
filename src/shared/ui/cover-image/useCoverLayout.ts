import { useState } from 'react'
import { type LayoutChangeEvent } from 'react-native'

/**
 * Aspect ratio measured from the cover container, used to shape the BlurHash
 * placeholder for a legacy cover that carries no server dimensions.
 *
 * The container re-measures on every layout (a rotation, a split-screen resize),
 * so the state updates only when the ratio genuinely changes.
 */
export const useCoverLayout = () => {
  const [measuredAspectRatio, setMeasuredAspectRatio] = useState<null | number>(null)

  const handleLayout = (event: LayoutChangeEvent) => {
    const { height, width } = event.nativeEvent.layout
    if (height <= 0 || width <= 0) return

    const nextAspectRatio = width / height
    setMeasuredAspectRatio(previous =>
      previous !== null && Math.abs(previous - nextAspectRatio) < 1e-3 ? previous : nextAspectRatio,
    )
  }

  return { handleLayout, measuredAspectRatio }
}
