import { useCallback, useEffect, useState } from 'react'
import { type APITypes, coversApi } from 'shared/api'
import { getHttpStatus } from 'shared/lib/error-utils'
import { reportError } from 'shared/model/error-dialog'
import {
  buildCoverUpdateBody,
  type CoverDrafts,
  type CoverField,
  draftsFromCover,
  isCoverDirty,
} from './coverDraft'

interface CoverEditState {
  applyChangedImage: (next: APITypes.CoverDto) => void
  applyRecalculatedField: (field: CoverField, next: APITypes.CoverDto) => void
  cover: APITypes.CoverDto | null
  drafts: CoverDrafts
  isDirty: boolean
  isLoading: boolean
  isNotFound: boolean
  isSaving: boolean
  label: string
  pendingBlurhash: null | string
  save: () => Promise<boolean>
  setColor: (field: keyof CoverDrafts, color: null | string) => void
  setLabel: (label: string) => void
}

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложку'
const SAVE_ERROR_MESSAGE = 'Не удалось сохранить обложку'
const HTTP_NOT_FOUND = 404

/**
 * Cover edit state: server entity, editable color drafts, the session-only
 * pending blurhash and save. The baseline doubles as the dirty reference, so a
 * recalculated (unsaved) blurhash alone marks the page dirty.
 * @param id - Cover UUID.
 */
export const useCoverEdit = (id: string): CoverEditState => {
  const [cover, setCover] = useState<APITypes.CoverDto | null>(null)
  const [drafts, setDrafts] = useState<CoverDrafts>({ bottomColor: null, primaryColor: null })
  const [label, setLabel] = useState('')
  const [pendingBlurhash, setPendingBlurhash] = useState<null | string>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isNotFound, setIsNotFound] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const applyServerCover = useCallback((next: APITypes.CoverDto) => {
    setCover(next)
    setDrafts(draftsFromCover(next))
    setLabel(next.label ?? '')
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

  const applyRecalculatedField = useCallback((field: CoverField, next: APITypes.CoverDto) => {
    if (field === 'blurhash') return setPendingBlurhash(next.blurhash)

    setDrafts(current =>
      field === 'primaryColor'
        ? { ...current, primaryColor: next.primaryColor }
        : { ...current, bottomColor: next.bottomColor },
    )
  }, [])

  const isDirty = isCoverDirty({ cover, drafts, label, pendingBlurhash })

  const save = useCallback(async () => {
    if (!cover || !isDirty) return false

    setIsSaving(true)
    try {
      const body = buildCoverUpdateBody({ cover, drafts, label, pendingBlurhash })
      const next = await coversApi.getCovers().coversControllerUpdate(cover.id, body)
      applyServerCover(next)

      return true
    } catch (error) {
      reportError(error, SAVE_ERROR_MESSAGE)

      return false
    } finally {
      setIsSaving(false)
    }
  }, [applyServerCover, cover, drafts, isDirty, label, pendingBlurhash])

  return {
    applyChangedImage: applyServerCover,
    applyRecalculatedField,
    cover,
    drafts,
    isDirty,
    isLoading,
    isNotFound,
    isSaving,
    label,
    pendingBlurhash,
    save,
    setColor,
    setLabel,
  }
}
