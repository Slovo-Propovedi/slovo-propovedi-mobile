import { useCallback, useState } from 'react'
import { type APITypes, coversApi } from 'shared/api'
import { getErrorMessage } from 'shared/lib/error-utils'

export interface CoverChange {
  artwork: string
  cover: APITypes.CoverDto | null
  coverId: null | string
}

interface CoverAttachState {
  attachCover: (fileName: string, fileUrl: string) => Promise<boolean>
  error: null | string
  isResolving: boolean
}

/**
 * Создаёт или находит обложку по имени загруженного файла (`POST /covers`,
 * идемпотентно по fileName) и отдаёт `coverId` вместе с URL через `onAttached`.
 * @param onAttached - Потребитель привязанной обложки.
 */
export const useCoverAttach = (onAttached: (change: CoverChange) => void): CoverAttachState => {
  const [isResolving, setIsResolving] = useState(false)
  const [error, setError] = useState<null | string>(null)

  const attachCover = useCallback(
    async (fileName: string, fileUrl: string): Promise<boolean> => {
      setIsResolving(true)
      setError(null)
      try {
        const cover = await coversApi.getCovers().coversControllerCreate({ fileName })
        onAttached({ artwork: fileUrl, cover, coverId: cover.id })
        return true
      } catch (attachError) {
        setError(getErrorMessage(attachError))
        return false
      } finally {
        setIsResolving(false)
      }
    },
    [onAttached],
  )

  return { attachCover, error, isResolving }
}
