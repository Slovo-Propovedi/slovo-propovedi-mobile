import { containRect } from './samplingGeometry'

const RGBA_CHANNELS = 4

export interface PixelPoint {
  x: number
  y: number
}

export interface SamplingBuffer {
  data: Uint8Array
  height: number
  /** Height of the sampled source region (the whole image or the bottom strip). */
  sourceHeight: number
  /** Source x of the region's top-left corner (always 0 today). */
  sourceLeft: number
  /** Source y of the region's top-left corner: 0 for the full image, strip top for a strip. */
  sourceTop: number
  sourceWidth: number
  width: number
}

export type SamplingMode = 'full' | 'strip'

interface DisplayGeometry {
  containerHeight: number
  containerWidth: number
  imageHeight: number
  imageWidth: number
}

const toHexChannel = (value: number) => value.toString(16).padStart(2, '0')

/**
 * Formats the RGB triplet at `offset` as a `#rrggbb` value.
 * @param data - Row-major RGBA bytes.
 * @param offset - Byte offset of the pixel.
 */
export const rgbaToHex = (data: Uint8Array, offset = 0): string =>
  `#${toHexChannel(data[offset])}${toHexChannel(data[offset + 1])}${toHexChannel(data[offset + 2])}`

/**
 * Maps a touch inside a `contentFit='contain'` image container to a source pixel.
 * Returns null for touches on the letterbox padding.
 * @param geometry - Container and image dimensions.
 * @param point - Touch position relative to the container.
 */
export const pointToImagePixel = (
  geometry: DisplayGeometry,
  point: PixelPoint,
): null | PixelPoint => {
  const rect = containRect(
    geometry.containerWidth,
    geometry.containerHeight,
    geometry.imageWidth,
    geometry.imageHeight,
  )
  if (rect.width <= 0 || rect.height <= 0) return null

  const relativeX = point.x - rect.left
  const relativeY = point.y - rect.top

  if (relativeX < 0 || relativeY < 0 || relativeX >= rect.width || relativeY >= rect.height)
    return null

  return {
    x: Math.min(
      geometry.imageWidth - 1,
      Math.floor((relativeX / rect.width) * geometry.imageWidth),
    ),
    y: Math.min(
      geometry.imageHeight - 1,
      Math.floor((relativeY / rect.height) * geometry.imageHeight),
    ),
  }
}

/**
 * Reads the live buffer color at a pixel, or null for out-of-bounds coordinates.
 * @param buffer - Decoded sampling buffer.
 * @param point - Pixel coordinates.
 */
export const readBufferColor = (buffer: SamplingBuffer, point: PixelPoint): null | string => {
  if (point.x < 0 || point.y < 0 || point.x >= buffer.width || point.y >= buffer.height) return null

  return rgbaToHex(buffer.data, (point.y * buffer.width + point.x) * RGBA_CHANNELS)
}
