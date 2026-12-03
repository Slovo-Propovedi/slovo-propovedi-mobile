import { useCallback, useRef, useState } from 'react'
import { reportError } from 'shared/model/error-dialog'
import { loadSamplingBuffer, samplePreciseColor } from './eyedropper'
import { type PixelPoint, type SamplingBuffer, type SamplingMode } from './samplingBuffer'

const LOAD_ERROR_MESSAGE = 'Не удалось подготовить пипетку'
const SAMPLE_ERROR_MESSAGE = 'Не удалось взять цвет'

interface BufferCache {
  buffers: Partial<Record<SamplingMode, SamplingBuffer>>
  uri: string
}

interface EyedropperState {
  buffer: null | SamplingBuffer
  isLoading: boolean
  prepare: (mode?: SamplingMode) => Promise<null | SamplingBuffer>
  sample: (pixel: PixelPoint) => Promise<null | string>
}

interface LoadedBuffer {
  buffer: SamplingBuffer
  uri: string
}

/**
 * Owns the eyedropper's sampling buffers (the whole image and the bottom strip)
 * and the precise 1×1 sample. Buffers are dropped whenever the cover image
 * changes; a new sampling session therefore never reads pixels of the previous
 * image.
 * @param uri - Current cover image URI.
 */
export const useEyedropper = (uri: null | string): EyedropperState => {
  const [loaded, setLoaded] = useState<LoadedBuffer | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const cached = useRef<BufferCache | null>(null)

  const prepare = useCallback(
    async (mode: SamplingMode = 'full') => {
      if (!uri) return null
      if (cached.current?.uri === uri) {
        const buffer = cached.current.buffers[mode]
        if (buffer) {
          setLoaded({ buffer, uri })

          return buffer
        }
      }

      setIsLoading(true)
      try {
        const next = await loadSamplingBuffer(uri, mode)
        const buffers =
          cached.current?.uri === uri
            ? { ...cached.current.buffers, [mode]: next }
            : { [mode]: next }
        cached.current = { buffers, uri }
        setLoaded({ buffer: next, uri })

        return next
      } catch (error) {
        reportError(error, LOAD_ERROR_MESSAGE)

        return null
      } finally {
        setIsLoading(false)
      }
    },
    [uri],
  )

  const sample = useCallback(
    async (pixel: PixelPoint) => {
      if (!uri) return null

      try {
        return await samplePreciseColor(uri, pixel)
      } catch (error) {
        reportError(error, SAMPLE_ERROR_MESSAGE)

        return null
      }
    },
    [uri],
  )

  const buffer = loaded && loaded.uri === uri ? loaded.buffer : null

  return { buffer, isLoading, prepare, sample }
}
