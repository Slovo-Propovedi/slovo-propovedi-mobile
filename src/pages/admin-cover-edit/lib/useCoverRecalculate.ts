import { useAction } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { type APITypes, coversApi } from 'shared/api'
import { getErrorMessage } from 'shared/lib/error-utils'
import { showToast } from 'shared/model'

export interface BlurhashComponents {
  linear: boolean
  x: number
  y: number
}

interface CoverRecalculateState {
  isRecalculating: boolean
  recalculate: (components: BlurhashComponents) => Promise<void>
}

const RECALCULATE_ERROR_MESSAGE = 'Не удалось пересчитать обложку'

/**
 * Recomputes colors and blurhash on the server WITHOUT persisting them (contract
 * semantics): the response seeds pending page values, and only a later PATCH
 * stores them. Component settings stay page-local.
 * @param id - Cover UUID.
 * @param onRecalculated - Applies the unsaved server result to the page state.
 */
export const useCoverRecalculate = (
  id: string,
  onRecalculated: (next: APITypes.CoverDto) => void,
): CoverRecalculateState => {
  const showToastAction = useAction(showToast)
  const [isRecalculating, setIsRecalculating] = useState(false)

  const recalculate = useCallback(
    async (components: BlurhashComponents) => {
      if (isRecalculating) return

      setIsRecalculating(true)
      try {
        const next = await coversApi
          .getCovers()
          .coversControllerRecalculate(id, { blurhashComponents: components })
        onRecalculated(next)
      } catch (error) {
        showToastAction(getErrorMessage(error) || RECALCULATE_ERROR_MESSAGE)
      } finally {
        setIsRecalculating(false)
      }
    },
    [id, isRecalculating, onRecalculated, showToastAction],
  )

  return { isRecalculating, recalculate }
}
