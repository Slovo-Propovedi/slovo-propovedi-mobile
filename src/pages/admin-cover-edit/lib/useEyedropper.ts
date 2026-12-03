import { useCallback, useRef, useState } from 'react'
import { reportError } from 'shared/model/error-dialog'
import { loadSamplingBuffer, samplePreciseColor } from './eyedropper'
import { type PixelPoint, type SamplingBuffer } from './samplingBuffer'

const LOAD_ERROR_MESSAGE = 'Не удалось подготовить пипетку'
const SAMPLE_ERROR_MESSAGE = 'Не удалось взять цвет'

interface EyedropperState {
  buffer: null | SamplingBuffer
  isLoading: boolean
  prepare: () => Promise<null | SamplingBuffer>
  sample: (pixel: PixelPoint) => Promise<null | string>
}

interface LoadedBuffer {
  buffer: SamplingBuffer
  uri: string
}

/**
 * Owns the eyedropper's one-time sampling buffer and the precise 1×1 sample.
 * The buffer is dropped whenever the cover image changes; a new sampling session
 * therefore never reads pixels of the previous image.
 * @param uri - Current cover image URI.
 */
export const useEyedropper = (uri: null | string): EyedropperState => {
  const [loaded, setLoaded] = useState<LoadedBuffer | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const cached = useRef<LoadedBuffer | null>(null)

  const prepare = useCallback(async () => {
    if (!uri) return null
    if (cached.current?.uri === uri) return cached.current.buffer

    setIsLoading(true)
    try {
      const next = await loadSamplingBuffer(uri)
      cached.current = { buffer: next, uri }
      setLoaded(cached.current)

      return next
    } catch (error) {
      reportError(error, LOAD_ERROR_MESSAGE)

      return null
    } finally {
      setIsLoading(false)
    }
  }, [uri])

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
