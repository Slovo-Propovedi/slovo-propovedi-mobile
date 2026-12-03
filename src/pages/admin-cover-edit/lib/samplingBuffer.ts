const RGBA_CHANNELS = 4

export interface PixelPoint {
  x: number
  y: number
}

export interface SamplingBuffer {
  data: Uint8Array
  height: number
  sourceHeight: number
  sourceWidth: number
  width: number
}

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
  const scale = Math.min(
    geometry.containerWidth / geometry.imageWidth,
    geometry.containerHeight / geometry.imageHeight,
  )
  const drawnWidth = geometry.imageWidth * scale
  const drawnHeight = geometry.imageHeight * scale
  const left = (geometry.containerWidth - drawnWidth) / 2
  const top = (geometry.containerHeight - drawnHeight) / 2
  const relativeX = point.x - left
  const relativeY = point.y - top

  if (relativeX < 0 || relativeY < 0 || relativeX >= drawnWidth || relativeY >= drawnHeight)
    return null

  return {
    x: Math.min(
      geometry.imageWidth - 1,
      Math.floor((relativeX / drawnWidth) * geometry.imageWidth),
    ),
    y: Math.min(
      geometry.imageHeight - 1,
      Math.floor((relativeY / drawnHeight) * geometry.imageHeight),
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
