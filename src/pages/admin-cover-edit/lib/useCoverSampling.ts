import { useState } from 'react'
import { type SamplingBuffer } from './samplingBuffer'
import { type CoverDrafts } from './useCoverEdit'

interface CoverSampling {
  close: () => void
  confirm: (color: string) => void
  session: null | SamplingSession
  toggle: (field: keyof CoverDrafts) => Promise<void>
}

interface SamplingSession {
  buffer: SamplingBuffer
  field: keyof CoverDrafts
}

/**
 * Owns the fullscreen eyedropper session: which color row is being sampled and
 * which sampling buffer the overlay renders. The precise sampler and color
 * setter are supplied by the screen.
 * @param params - Buffer loader and draft color setter.
 * @param params.prepare - Loads the sampling buffer for the current cover.
 * @param params.setColor - Writes the confirmed color to a cover draft.
 */
export const useCoverSampling = ({
  prepare,
  setColor,
}: {
  prepare: () => Promise<null | SamplingBuffer>
  setColor: (field: keyof CoverDrafts, color: null | string) => void
}): CoverSampling => {
  const [session, setSession] = useState<null | SamplingSession>(null)

  const toggle = async (field: keyof CoverDrafts) => {
    if (session?.field === field) {
      setSession(null)

      return
    }

    const buffer = await prepare()
    if (buffer) setSession({ buffer, field })
  }

  const confirm = (color: string) => {
    if (session) setColor(session.field, color)
    setSession(null)
  }

  return { close: () => setSession(null), confirm, session, toggle }
}
