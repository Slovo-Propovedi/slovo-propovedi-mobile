import { useCallback, useRef } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import {
  type PixelPoint,
  pointToImagePixel,
  readBufferColor,
  type SamplingBuffer,
} from './samplingBuffer'
import { unzoomPoint } from './samplingZoom'

interface LiveSampling {
  finish: () => Promise<void>
  move: (x: number, y: number, scale?: number, panX?: number, panY?: number) => void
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
    (x: number, y: number, scale = 1, panX = 0, panY = 0) => {
      // The displayed image is scaled from its centre and scrolled by the
      // custom scrollbars: undo both transforms before mapping the touch onto
      // a source pixel.
      const point = unzoomPoint(
        { x, y },
        { x: containerWidth / 2, y: containerHeight / 2 },
        scale,
        { x: panX, y: panY },
      )

      lastPoint.current = pointToImagePixel(
        {
          containerHeight,
          containerWidth,
          imageHeight: buffer.sourceHeight,
          imageWidth: buffer.sourceWidth,
        },
        point,
      )

      const livePixel = pointToImagePixel(
        {
          containerHeight,
          containerWidth,
          imageHeight: buffer.height,
          imageWidth: buffer.width,
        },
        point,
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

    // The buffer may describe a sub-region (the bottom strip): offset the
    // region pixel back into original-image coordinates before the 1×1 crop.
    const hex = await sample({
      x: pixel.x + buffer.sourceLeft,
      y: pixel.y + buffer.sourceTop,
    })
    if (!hex) return

    color.value = hex
    onColorChange(hex)
  }, [buffer.sourceLeft, buffer.sourceTop, color, onColorChange, sample])
  /* eslint-enable react-hooks/immutability -- end of the intentional shared-value mutation block */

  return { finish, move }
}
