import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { decode } from 'jpeg-js'
import { base64ToBytes } from 'shared/lib/base64'
import { type PixelPoint, rgbaToHex, type SamplingBuffer } from './samplingBuffer'

// Client-side pixel work for the eyedropper is limited to reading colors: one
// low-resolution JPEG pass gives a fast in-memory buffer for live sampling, and a
// 1×1 crop of the original gives the precise color on release. Colors and
// blurhashes themselves are computed by the server.

const SAMPLING_WIDTH = 160
const JPEG_QUALITY = 0.8

const decodeBase64Jpeg = (base64: string | undefined) => {
  if (!base64) throw new Error('Image manipulator returned no base64 payload')

  return decode(base64ToBytes(base64), { formatAsRGBA: true, useTArray: true })
}

/**
 * Loads the cover once at ~160 px wide and decodes it to an RGBA buffer so the
 * live eyedropper reads colors without a native round-trip per frame.
 * @param uri - Cover image URI.
 */
export const loadSamplingBuffer = async (uri: string): Promise<SamplingBuffer> => {
  const context = ImageManipulator.manipulate(uri)

  try {
    const source = await context.renderAsync()
    const target =
      source.width > SAMPLING_WIDTH ? context.resize({ width: SAMPLING_WIDTH }) : context
    const rendered = await target.renderAsync()

    try {
      const saved = await rendered.saveAsync({
        base64: true,
        compress: JPEG_QUALITY,
        format: SaveFormat.JPEG,
      })
      const decoded = decodeBase64Jpeg(saved.base64)

      return {
        data: decoded.data,
        height: decoded.height,
        sourceHeight: source.height,
        sourceWidth: source.width,
        width: decoded.width,
      }
    } finally {
      rendered.release()
      source.release()
    }
  } finally {
    context.release()
  }
}

/**
 * Samples the exact color of a source pixel through a 1×1 crop of the original.
 * @param uri - Cover image URI.
 * @param pixel - Pixel coordinates in the original image.
 */
export const samplePreciseColor = async (uri: string, pixel: PixelPoint): Promise<string> => {
  const context = ImageManipulator.manipulate(uri)

  try {
    const source = await context.renderAsync()
    const x = Math.min(Math.max(0, Math.trunc(pixel.x)), source.width - 1)
    const y = Math.min(Math.max(0, Math.trunc(pixel.y)), source.height - 1)
    const cropped = await context
      .crop({ height: 1, originX: x, originY: y, width: 1 })
      .renderAsync()

    try {
      const saved = await cropped.saveAsync({
        base64: true,
        compress: 1,
        format: SaveFormat.JPEG,
      })

      return rgbaToHex(decodeBase64Jpeg(saved.base64).data)
    } finally {
      cropped.release()
      source.release()
    }
  } finally {
    context.release()
  }
}
