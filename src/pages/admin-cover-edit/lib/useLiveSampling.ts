import { useCallback, useRef } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import {
  type PixelPoint,
  pointToImagePixel,
  readBufferColor,
  type SamplingBuffer,
} from './samplingBuffer'

interface LiveSampling {
  finish: () => Promise<void>
  move: (x: number, y: number) => void
}

/**
 * JS-side pixel work for the fullscreen eyedropper: live buffer colors while
 * the finger moves and a precise 1×1 sample on release. Release only refines
 * the shown color — committing is the confirm button's job.
 * @param params - Buffer, sampled color storage and precise sampler.
 * @param params.buffer - Decoded sampling buffer.
 * @param params.color - Shared value holding the color shown in the square.
 * @param params.containerHeight - Displayed image height.
 * @param params.containerWidth - Displayed image width.
 * @param params.onColorChange - Receives every shown color for the confirm button.
 * @param params.sample - Precise 1×1 sampler used on release.
 */
export const useLiveSampling = ({
  buffer,
  color,
  containerHeight,
  containerWidth,
  onColorChange,
  sample,
}: {
  buffer: SamplingBuffer
  color: SharedValue<string>
  containerHeight: number
  containerWidth: number
  onColorChange: (color: string) => void
  sample: (pixel: PixelPoint) => Promise<null | string>
}): LiveSampling => {
  const lastPoint = useRef<null | PixelPoint>(null)

  /* eslint-disable react-hooks/immutability -- Reanimated shared value: intentional .value mutation from JS callbacks scheduled by the gesture */
  const move = useCallback(
    (x: number, y: number) => {
      lastPoint.current = pointToImagePixel(
        {
          containerHeight,
          containerWidth,
          imageHeight: buffer.sourceHeight,
          imageWidth: buffer.sourceWidth,
        },
        { x, y },
      )

      const livePixel = pointToImagePixel(
        {
          containerHeight,
          containerWidth,
          imageHeight: buffer.height,
          imageWidth: buffer.width,
        },
        { x, y },
      )
      if (!livePixel) return

      const hex = readBufferColor(buffer, livePixel)
      if (!hex) return

      color.value = hex
      onColorChange(hex)
    },
    [buffer, color, containerHeight, containerWidth, onColorChange],
  )

  const finish = useCallback(async () => {
    const pixel = lastPoint.current
    if (!pixel) return

    const hex = await sample(pixel)
    if (!hex) return

    color.value = hex
    onColorChange(hex)
  }, [color, onColorChange, sample])
  /* eslint-enable react-hooks/immutability -- end of the intentional shared-value mutation block */

  return { finish, move }
}
