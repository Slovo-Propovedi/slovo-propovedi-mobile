import { useCallback, useEffect, useState } from 'react'
import { type APITypes, coversApi } from 'shared/api'
import { getHttpStatus } from 'shared/lib/error-utils'
import { reportError } from 'shared/model/error-dialog'

export interface CoverDrafts {
  bottomColor: null | string
  primaryColor: null | string
}

interface CoverEditState {
  applyChangedImage: (next: APITypes.CoverDto) => void
  applyRecalculated: (next: APITypes.CoverDto) => void
  cover: APITypes.CoverDto | null
  drafts: CoverDrafts
  isDirty: boolean
  isLoading: boolean
  isNotFound: boolean
  isSaving: boolean
  pendingBlurhash: null | string
  save: () => Promise<boolean>
  setColor: (field: keyof CoverDrafts, color: null | string) => void
}

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложку'
const SAVE_ERROR_MESSAGE = 'Не удалось сохранить обложку'
const HTTP_NOT_FOUND = 404

const draftsFromCover = (cover: APITypes.CoverDto): CoverDrafts => ({
  bottomColor: cover.bottomColor,
  primaryColor: cover.primaryColor,
})

/**
 * Cover edit state: server entity, editable color drafts, the session-only
 * pending blurhash and save. The baseline doubles as the dirty reference, so a
 * recalculated (unsaved) blurhash alone marks the page dirty.
 * @param id - Cover UUID.
 */
export const useCoverEdit = (id: string): CoverEditState => {
  const [cover, setCover] = useState<APITypes.CoverDto | null>(null)
  const [drafts, setDrafts] = useState<CoverDrafts>({ bottomColor: null, primaryColor: null })
  const [pendingBlurhash, setPendingBlurhash] = useState<null | string>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isNotFound, setIsNotFound] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const applyServerCover = useCallback((next: APITypes.CoverDto) => {
    setCover(next)
    setDrafts(draftsFromCover(next))
    setPendingBlurhash(null)
  }, [])

  useEffect(() => {
    let isActive = true

    const load = async () => {
      setIsLoading(true)
      setIsNotFound(false)
      try {
        const next = await coversApi.getCovers().coversControllerFindOne(id)
        if (isActive) applyServerCover(next)
      } catch (error) {
        if (!isActive) return
        if (getHttpStatus(error) === HTTP_NOT_FOUND) setIsNotFound(true)
        else reportError(error, LOAD_ERROR_MESSAGE)
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [applyServerCover, id])

  const setColor = useCallback((field: keyof CoverDrafts, color: null | string) => {
    setDrafts(current => ({ ...current, [field]: color }))
  }, [])

  const applyRecalculated = useCallback((next: APITypes.CoverDto) => {
    setDrafts(draftsFromCover(next))
    setPendingBlurhash(next.blurhash)
  }, [])

  const isDirty =
    pendingBlurhash !== null ||
    (cover !== null &&
      (drafts.primaryColor !== cover.primaryColor || drafts.bottomColor !== cover.bottomColor))

  const save = useCallback(async () => {
    if (!cover || !isDirty) return false

    setIsSaving(true)
    try {
      const body: APITypes.UpdateCoverDto = {
        bottomColor: drafts.bottomColor,
        primaryColor: drafts.primaryColor,
      }
      if (pendingBlurhash !== null) body.blurhash = pendingBlurhash

      const next = await coversApi.getCovers().coversControllerUpdate(cover.id, body)
      applyServerCover(next)

      return true
    } catch (error) {
      reportError(error, SAVE_ERROR_MESSAGE)

      return false
    } finally {
      setIsSaving(false)
    }
  }, [applyServerCover, cover, drafts, isDirty, pendingBlurhash])

  return {
    applyChangedImage: applyServerCover,
    applyRecalculated,
    cover,
    drafts,
    isDirty,
    isLoading,
    isNotFound,
    isSaving,
    pendingBlurhash,
    save,
    setColor,
  }
}
