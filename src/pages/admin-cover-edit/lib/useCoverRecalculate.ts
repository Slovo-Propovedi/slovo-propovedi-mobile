import { useCallback, useRef, useState } from 'react'
import { type APITypes, coversApi } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'
import { type CoverField } from './coverDraft'

export interface BlurhashComponents {
  linear: boolean
  x: number
  y: number
}

type BusyFields = Record<CoverField, boolean>

interface CoverRecalculateState {
  isRecalculating: (field: CoverField) => boolean
  recalculate: (
    field: CoverField,
    components: BlurhashComponents,
  ) => Promise<APITypes.CoverDto | null>
}

const INITIAL_BUSY: BusyFields = { blurhash: false, bottomColor: false, primaryColor: false }
const REGENERATE_ERRORS: Record<CoverField, string> = {
  blurhash: 'Не удалось перегенерировать блюрхеш',
  bottomColor: 'Не удалось перегенерировать нижний цвет',
  primaryColor: 'Не удалось перегенерировать основной цвет',
}

/**
 * Recomputes a single server-computed value WITHOUT persisting it (contract
 * semantics): the caller takes only the requested field from the response and
 * keeps it as a pending page value, while a later PATCH stores it. Each field
 * carries its own busy flag, so the three regenerate buttons spin and disable
 * independently. Component settings stay page-local.
 * @param id - Cover UUID.
 */
export const useCoverRecalculate = (id: string): CoverRecalculateState => {
  const [busy, setBusy] = useState<BusyFields>(INITIAL_BUSY)
  const busyRef = useRef<BusyFields>(INITIAL_BUSY)

  const setFieldBusy = useCallback((field: CoverField, value: boolean) => {
    busyRef.current = { ...busyRef.current, [field]: value }
    setBusy(busyRef.current)
  }, [])

  const recalculate = useCallback(
    async (field: CoverField, components: BlurhashComponents) => {
      if (busyRef.current[field]) return null

      setFieldBusy(field, true)
      try {
        return await coversApi
          .getCovers()
          .coversControllerRecalculate(id, { blurhashComponents: components })
      } catch (error) {
        reportError(error, REGENERATE_ERRORS[field])

        return null
      } finally {
        setFieldBusy(field, false)
      }
    },
    [id, setFieldBusy],
  )

  return { isRecalculating: field => busy[field], recalculate }
}
