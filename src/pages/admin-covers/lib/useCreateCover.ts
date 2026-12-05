import { useAction } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { pickCoverImage } from 'widgets/admin-form-pickers'
import { type APITypes, coversApi, uploadSermonFile } from 'shared/api'
import { getErrorMessage } from 'shared/lib/error-utils'
import { showToast } from 'shared/model'

interface CreateCoverState {
  createCover: () => Promise<APITypes.CoverDto | null>
  isUploading: boolean
  progress: number
}

/**
 * Uploads a picked image and creates its cover (`POST /covers`, idempotent by
 * file name). The server computes colors and blurhash; the client only uploads
 * and navigates to the returned cover's UUID.
 * @param onCreated - Called with the created cover (navigation/refresh).
 */
export const useCreateCover = (onCreated: (cover: APITypes.CoverDto) => void): CreateCoverState => {
  const showToastAction = useAction(showToast)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const createCover = useCallback(async () => {
    if (isUploading) return null

    let asset
    try {
      asset = await pickCoverImage()
    } catch (error) {
      showToastAction(getErrorMessage(error))

      return null
    }
    if (!asset) return null

    setIsUploading(true)
    setProgress(0)
    try {
      const uploaded = await uploadSermonFile(asset, { onProgress: setProgress })
      const cover = await coversApi.getCovers().coversControllerCreate({
        fileName: uploaded.fileName,
      })
      onCreated(cover)

      return cover
    } catch (error) {
      showToastAction(getErrorMessage(error))

      return null
    } finally {
      setIsUploading(false)
      setProgress(0)
    }
  }, [isUploading, onCreated, showToastAction])

  return { createCover, isUploading, progress }
}
