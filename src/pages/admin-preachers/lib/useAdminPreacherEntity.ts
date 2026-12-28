import { useEffect, useState } from 'react'
import { type APITypes, preachersApi } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'

export interface AdminPreacherEntityState {
  isLoading: boolean
  isNotFound: boolean
  preacher: APITypes.PreacherEntity | null
}

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповедника'

/**
 * Загрузка одного проповедника для формы редактирования (стабильные пропсы).
 * @param id - Идентификатор проповедника.
 */
export const useAdminPreacherEntity = (id: string): AdminPreacherEntityState => {
  const [preacher, setPreacher] = useState<APITypes.PreacherEntity | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isNotFound, setIsNotFound] = useState(false)

  useEffect(() => {
    let isActive = true

    const load = async () => {
      if (!id) {
        setIsNotFound(true)
        setIsLoading(false)
        return
      }

      try {
        const entity = await preachersApi.getPreachers().preacherControllerFindOne(id)
        if (isActive) setPreacher(entity)
      } catch (error) {
        if (isActive) {
          setIsNotFound(true)
          reportError(error, LOAD_ERROR_MESSAGE)
        }
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [id])

  return { isLoading, isNotFound, preacher }
}
