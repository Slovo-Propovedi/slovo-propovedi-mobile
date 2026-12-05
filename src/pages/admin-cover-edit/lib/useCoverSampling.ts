import { useState } from 'react'
import { type CoverDrafts } from './coverDraft'
import { type SamplingBuffer, type SamplingMode } from './samplingBuffer'

interface CoverSampling {
  close: () => void
  confirm: (color: string) => void
  preparingField: keyof CoverDrafts | null
  session: null | SamplingSession
  toggle: (field: keyof CoverDrafts) => Promise<void>
}

interface SamplingSession {
  buffer: SamplingBuffer
  field: keyof CoverDrafts
  mode: SamplingMode
}

/**
 * The bottomColor row is picked from the cover's bottom strip; the primary
 * color keeps the whole image.
 * @param field - Cover draft field being sampled.
 */
export const samplingModeFor = (field: keyof CoverDrafts): SamplingMode =>
  field === 'bottomColor' ? 'strip' : 'full'

/**
 * Owns the fullscreen eyedropper session: which color row is being sampled,
 * which sampling buffer the overlay renders and whether it shows the whole
 * image or the bottom strip. The precise sampler and color setter are supplied
 * by the screen.
 * @param params - Buffer loader and draft color setter.
 * @param params.prepare - Loads the sampling buffer for the requested region.
 * @param params.setColor - Writes the confirmed color to a cover draft.
 */
export const useCoverSampling = ({
  prepare,
  setColor,
}: {
  prepare: (mode: SamplingMode) => Promise<null | SamplingBuffer>
  setColor: (field: keyof CoverDrafts, color: null | string) => void
}): CoverSampling => {
  const [preparingField, setPreparingField] = useState<keyof CoverDrafts | null>(null)
  const [session, setSession] = useState<null | SamplingSession>(null)

  const toggle = async (field: keyof CoverDrafts) => {
    if (session?.field === field) {
      setSession(null)

      return
    }

    const mode = samplingModeFor(field)
    setPreparingField(field)
    try {
      const buffer = await prepare(mode)
      if (buffer) setSession({ buffer, field, mode })
    } finally {
      setPreparingField(null)
    }
  }

  const confirm = (color: string) => {
    if (session) setColor(session.field, color)
    setSession(null)
  }

  return { close: () => setSession(null), confirm, preparingField, session, toggle }
}
