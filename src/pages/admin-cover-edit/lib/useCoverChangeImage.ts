import { useAction } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { pickCoverImage } from 'widgets/admin-form-pickers'
import { type APITypes, coversApi, uploadSermonFile } from 'shared/api'
import { getErrorMessage } from 'shared/lib/error-utils'
import { showToast } from 'shared/model'

const CHANGE_SUCCESS_MESSAGE = 'Изображение обновлено'

interface CoverChangeImageState {
  changeImage: () => Promise<void>
  isChanging: boolean
}

/**
 * Replaces the cover's image: pick → upload (`POST /files`) → PATCH `{ fileName }`.
 * The server recomputes colors and blurhash and keeps the cover UUID stable, so
 * the page simply re-seeds from the PATCH response.
 * @param id - Cover UUID.
 * @param onChanged - Applies the server response to the page state.
 */
export const useCoverChangeImage = (
  id: string,
  onChanged: (next: APITypes.CoverDto) => void,
): CoverChangeImageState => {
  const showToastAction = useAction(showToast)
  const [isChanging, setIsChanging] = useState(false)

  const changeImage = useCallback(async () => {
    if (isChanging) return

    let asset
    try {
      asset = await pickCoverImage()
    } catch (error) {
      showToastAction(getErrorMessage(error))

      return
    }
    if (!asset) return

    setIsChanging(true)
    try {
      const uploaded = await uploadSermonFile(asset)
      const next = await coversApi
        .getCovers()
        .coversControllerUpdate(id, { fileName: uploaded.fileName })
      onChanged(next)
      showToastAction(CHANGE_SUCCESS_MESSAGE)
    } catch (error) {
      showToastAction(getErrorMessage(error))
    } finally {
      setIsChanging(false)
    }
  }, [id, isChanging, onChanged, showToastAction])

  return { changeImage, isChanging }
}
